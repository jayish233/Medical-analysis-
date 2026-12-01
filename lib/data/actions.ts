"use server";

import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { after } from "next/server";
import type { CreateProfileInput, ReviewState } from "@/lib/contracts/domain";
import {
  createProfileSchema,
  editFactSchema,
  factActionSchema,
  profileIdSchema,
  resolveConflictSchema,
  updateContactsSchema,
} from "@/lib/contracts/schemas";
import { consolidateProfile } from "@/lib/ai/consolidate";
import { extractDocument, findStalledDocumentIds, STALE_EXTRACTION_MS } from "@/lib/ai/extract";
import { canonicalBloodGroup } from "@/lib/ai/merge";
import { assertOwnsProfile, isUuid, requireUser } from "@/lib/authz";
import { processingStatusFor, isConflictFact } from "@/lib/data";
import { db } from "@/lib/db";
import { cards, documents, emergencyContacts, facts, profileFacts, profiles } from "@/lib/db/schema";
import { seedDemoProfile } from "@/lib/demo";
import { errorLabel } from "@/lib/log";
import { buildSnapshot } from "@/lib/snapshot";
import { deleteFiles } from "@/lib/storage";
import { newShareToken } from "@/lib/tokens";

export async function createProfile(input: CreateProfileInput) {
  const user = await requireUser();
  const parsed = createProfileSchema.parse({ ...input, dob: input.dob ?? "" });
  const [row] = await db
    .insert(profiles)
    .values({ userId: user.id, fullName: parsed.fullName, dob: parsed.dob || null, sex: parsed.sex, relation: parsed.relation })
    .returning({ id: profiles.id, fullName: profiles.fullName });
  return row;
}

/**
 * Status poll. Also drives the pipeline: retries stalled extractions and, once every
 * document is done, claims and runs consolidation (atomic claim, so concurrent polls are safe).
 */
export async function pollProcessingStatus(profileId: string, _tick: number) {
  const user = await requireUser();
  profileIdSchema.parse({ profileId });
  const profile = await assertOwnsProfile(user.id, profileId);
  const status = await processingStatusFor(profile);

  for (const documentId of await findStalledDocumentIds(profileId)) {
    after(() => extractDocument(documentId));
  }

  if (status.consolidating) {
    const staleBefore = new Date(Date.now() - STALE_EXTRACTION_MS);
    const [claimed] = await db
      .update(profiles)
      .set({ consolidationStartedAt: new Date() })
      .where(
        and(
          eq(profiles.id, profileId),
          eq(profiles.status, "processing"),
          or(isNull(profiles.consolidationStartedAt), lt(profiles.consolidationStartedAt, staleBefore)),
        ),
      )
      .returning({ id: profiles.id });
    if (claimed) {
      after(async () => {
        try {
          await consolidateProfile(profileId, { ai: true });
        } catch (error) {
          console.error(JSON.stringify({ event: "consolidate_failed", profileId, error: errorLabel(error) }));
        }
      });
    }
  }
  return status;
}

export async function confirmFact(input: { profileId: string; factId: string }) {
  const parsed = factActionSchema.parse(input);
  const confirmedAt = new Date();
  await updateOwnedFact(parsed.profileId, parsed.factId, { reviewState: "confirmed", confirmedAt });
  return { factId: parsed.factId, reviewState: "confirmed" as ReviewState, confirmedAt: confirmedAt.toISOString() };
}

export async function editFact(input: { profileId: string; factId: string; value: string }) {
  const parsed = editFactSchema.parse(input);
  const confirmedAt = new Date();
  await updateOwnedFact(parsed.profileId, parsed.factId, { value: parsed.value, reviewState: "edited", confirmedAt });
  return { factId: parsed.factId, value: parsed.value, reviewState: "edited" as ReviewState, confirmedAt: confirmedAt.toISOString() };
}

export async function rejectFact(input: { profileId: string; factId: string }) {
  const parsed = factActionSchema.parse(input);
  await updateOwnedFact(parsed.profileId, parsed.factId, { reviewState: "rejected", confirmedAt: new Date() });
  return { factId: parsed.factId, reviewState: "rejected" as ReviewState };
}

export async function resolveConflict(input: {
  profileId: string;
  conflictId: string;
  choice: { type: "option"; factId: string } | { type: "manual"; value: string };
}) {
  const parsed = resolveConflictSchema.parse(input);
  const user = await requireUser();
  await assertOwnsProfile(user.id, parsed.profileId);
  const row = await findProfileFact(parsed.profileId, parsed.conflictId);
  if (!row || !isConflictFact(row)) throw new Error("Conflict not found");

  let value: string;
  if (parsed.choice.type === "option") {
    const factId = parsed.choice.factId;
    if (!row.sourceFactIds.includes(factId)) throw new Error("That option is not part of this conflict");
    const [fact] = await db.select().from(facts).where(eq(facts.id, factId)).limit(1);
    if (!fact) throw new Error("Option not found");
    value = canonicalBloodGroup(fact);
  } else {
    value = canonicalBloodGroup({ value: parsed.choice.value, normalized: null });
  }
  const reviewState: ReviewState = parsed.choice.type === "manual" ? "edited" : "confirmed";
  await db.update(profileFacts).set({ value, reviewState, confirmedAt: new Date() }).where(eq(profileFacts.id, row.id));
  return { conflictId: parsed.conflictId, value, reviewState };
}

/** Publish gate: no critical fact may still need review. Republishing keeps the QR token. */
export async function publishCard(input: { profileId: string }) {
  const parsed = profileIdSchema.parse(input);
  const user = await requireUser();
  const profile = await assertOwnsProfile(user.id, parsed.profileId);

  const pfRows = await db.select().from(profileFacts).where(eq(profileFacts.profileId, profile.id));
  if (pfRows.some((row) => row.isCritical && row.reviewState === "needs_review")) {
    throw new Error("Review every critical fact before publishing");
  }

  const [contacts, labDates] = await Promise.all([
    db.select().from(emergencyContacts).where(eq(emergencyContacts.profileId, profile.id)).orderBy(emergencyContacts.sortOrder),
    labDatesFor(profile.id, pfRows),
  ]);
  const now = new Date();
  const snapshot = buildSnapshot({
    profile,
    facts: pfRows,
    labDates,
    contacts: contacts.map(({ name, relation, phone }) => ({ name, relation, phone })),
    now,
  });

  const [card] = await db
    .insert(cards)
    .values({ profileId: profile.id, token: newShareToken(), snapshot, publishedAt: now })
    .onConflictDoUpdate({ target: cards.profileId, set: { snapshot, publishedAt: now } })
    .returning({ token: cards.token });
  await db.update(profiles).set({ status: "live", updatedAt: now }).where(eq(profiles.id, profile.id));
  return { profileId: profile.id, token: card.token, publishedAt: now.toISOString() };
}

/** Rotate the token: the old QR stops working immediately. */
export async function revokeCard(input: { profileId: string }) {
  const parsed = profileIdSchema.parse(input);
  const user = await requireUser();
  await assertOwnsProfile(user.id, parsed.profileId);
  const [card] = await db
    .update(cards)
    .set({ token: newShareToken() })
    .where(eq(cards.profileId, parsed.profileId))
    .returning({ token: cards.token });
  if (!card) throw new Error("No card to revoke");
  return { token: card.token, revokedAt: new Date().toISOString() };
}

/** Contacts are not medical facts, so a live card picks them up without re-review. */
export async function updateContacts(input: {
  profileId: string;
  contacts: { name: string; relation: string; phone: string }[];
}) {
  const parsed = updateContactsSchema.parse(input);
  const user = await requireUser();
  await assertOwnsProfile(user.id, parsed.profileId);
  await db.batch([
    db.delete(emergencyContacts).where(eq(emergencyContacts.profileId, parsed.profileId)),
    ...(parsed.contacts.length > 0
      ? [db.insert(emergencyContacts).values(parsed.contacts.map((contact, sortOrder) => ({ ...contact, profileId: parsed.profileId, sortOrder })))]
      : []),
    db
      .update(cards)
      .set({ snapshot: sql`jsonb_set(${cards.snapshot}, '{contacts}', ${JSON.stringify(parsed.contacts)}::jsonb)` })
      .where(eq(cards.profileId, parsed.profileId)),
  ]);
  return { profileId: parsed.profileId, contacts: parsed.contacts };
}

/** Deletes stored files first, then the rows (cascade). If file deletion fails, nothing is removed. */
export async function deleteProfile(input: { profileId: string }) {
  const parsed = profileIdSchema.parse(input);
  const user = await requireUser();
  await assertOwnsProfile(user.id, parsed.profileId);
  const files = await db.select({ pathname: documents.blobPathname }).from(documents).where(eq(documents.profileId, parsed.profileId));
  await deleteFiles(files.flatMap((file) => (file.pathname ? [file.pathname] : [])));
  await db.delete(profiles).where(and(eq(profiles.id, parsed.profileId), eq(profiles.userId, user.id)));
  return { deleted: true };
}

/** Adds the synthetic demo profile to the signed-in account. */
export async function restoreSampleProfiles() {
  const user = await requireUser();
  await seedDemoProfile(user.id);
  return { restored: true };
}

// ── helpers ──────────────────────────────────────────────────────────────

async function findProfileFact(profileId: string, factId: string) {
  if (!isUuid(factId)) return null;
  const [row] = await db
    .select()
    .from(profileFacts)
    .where(and(eq(profileFacts.id, factId), eq(profileFacts.profileId, profileId)))
    .limit(1);
  return row ?? null;
}

async function updateOwnedFact(
  profileId: string,
  factId: string,
  values: Partial<Pick<typeof profileFacts.$inferInsert, "value" | "reviewState" | "confirmedAt">>,
) {
  const user = await requireUser();
  await assertOwnsProfile(user.id, profileId);
  if (!isUuid(factId)) throw new Error("Fact not found");
  const [row] = await db
    .update(profileFacts)
    .set(values)
    .where(and(eq(profileFacts.id, factId), eq(profileFacts.profileId, profileId)))
    .returning({ id: profileFacts.id });
  if (!row) throw new Error("Fact not found");
}

/** Newest document date behind each lab fact, keyed by fact value. */
async function labDatesFor(profileId: string, pfRows: (typeof profileFacts.$inferSelect)[]) {
  const rows = await db
    .select({ factId: facts.id, docDate: documents.docDate })
    .from(facts)
    .innerJoin(documents, eq(documents.id, facts.documentId))
    .where(eq(facts.profileId, profileId));
  const dateOf = new Map(rows.map((row) => [row.factId, row.docDate]));
  return new Map(
    pfRows
      .filter((row) => row.category === "lab_result")
      .map((row) => [row.value, row.sourceFactIds.map((id) => dateOf.get(id) ?? null).find(Boolean) ?? null]),
  );
}
