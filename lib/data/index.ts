import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import type {
  Alert,
  Conflict,
  Document,
  EmergencyCard,
  EmergencyContact,
  FactSource,
  ProcessingStatus,
  Profile,
  ProfileFact,
  ProfileSummary,
  ReviewFact,
  ReviewPayload,
} from "@/lib/contracts/domain";
import { canonicalBloodGroup } from "@/lib/ai/merge";
import { findOwnedProfile, isUuid, type ProfileRow, requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import {
  alerts,
  cards,
  cardViews,
  documents,
  emergencyContacts,
  facts,
  profileFacts,
  profiles,
} from "@/lib/db/schema";
import { ageFromDob, appOrigin, formatDate } from "@/lib/format";
import { looksLikeShareToken, uaFamily } from "@/lib/tokens";

type DocumentRow = typeof documents.$inferSelect;
type FactRow = typeof facts.$inferSelect;
type ProfileFactRow = typeof profileFacts.$inferSelect;

export async function listProfiles(): Promise<ProfileSummary[]> {
  const user = await requireUser();
  const rows = await db.select().from(profiles).where(eq(profiles.userId, user.id)).orderBy(desc(profiles.updatedAt));
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);

  const [docCounts, factCounts, alertCounts, viewCounts] = await Promise.all([
    db
      .select({ profileId: documents.profileId, n: count() })
      .from(documents)
      .where(inArray(documents.profileId, ids))
      .groupBy(documents.profileId),
    db
      .select({
        profileId: profileFacts.profileId,
        n: sql<number>`count(*) filter (where ${profileFacts.reviewState} <> 'rejected')`.mapWith(Number),
        open: sql<number>`count(*) filter (where ${profileFacts.reviewState} = 'needs_review')`.mapWith(Number),
      })
      .from(profileFacts)
      .where(inArray(profileFacts.profileId, ids))
      .groupBy(profileFacts.profileId),
    db
      .select({ profileId: alerts.profileId, n: count() })
      .from(alerts)
      .where(and(inArray(alerts.profileId, ids), eq(alerts.severity, "high"), isNull(alerts.dismissedAt)))
      .groupBy(alerts.profileId),
    db
      .select({ profileId: cards.profileId, n: count(cardViews.id) })
      .from(cards)
      .leftJoin(cardViews, eq(cardViews.cardId, cards.id))
      .where(inArray(cards.profileId, ids))
      .groupBy(cards.profileId),
  ]);
  const lookup = <T extends { profileId: string }>(list: T[], id: string) => list.find((item) => item.profileId === id);

  return rows.map((row) => {
    const documentCount = lookup(docCounts, row.id)?.n ?? 0;
    const factInfo = lookup(factCounts, row.id);
    return {
      ...toProfile(row),
      age: ageFromDob(row.dob, new Date()),
      needsReviewCount: factInfo?.open ?? 0,
      documentCount,
      factCount: factInfo?.n ?? 0,
      viewCount: lookup(viewCounts, row.id)?.n ?? 0,
      alertCount: lookup(alertCounts, row.id)?.n ?? 0,
      updatedLabel: `${documentCount === 0 ? "Created" : "Updated"} ${formatDate(row.updatedAt.toISOString())}`,
      emptyDetail: documentCount === 0 ? "No documents yet." : null,
      action: row.status === "live" ? "card" : row.status === "needs_review" ? "review" : "upload",
    };
  });
}

export async function getProfile(profileId: string): Promise<Profile | null> {
  const user = await requireUser();
  const row = await findOwnedProfile(user.id, profileId);
  return row ? toProfile(row) : null;
}

export async function listDocuments(profileId: string): Promise<Document[]> {
  const user = await requireUser();
  if (!(await findOwnedProfile(user.id, profileId))) return [];
  const rows = await db.select().from(documents).where(eq(documents.profileId, profileId)).orderBy(asc(documents.createdAt));
  return rows.map(toDocument);
}

export async function getDocumentFileUrl(documentId: string): Promise<string | null> {
  const user = await requireUser();
  const row = await findOwnedDocument(user.id, documentId);
  return row?.blobPathname ? fileUrl(row.id) : null;
}

/** Read-only status. The poll action is what kicks extraction and consolidation. */
export async function getProcessingStatus(profileId: string, _tick = 0): Promise<ProcessingStatus> {
  const user = await requireUser();
  const profile = await findOwnedProfile(user.id, profileId);
  if (!profile) throw new Error("Profile not found");
  return processingStatusFor(profile);
}

export async function processingStatusFor(profile: ProfileRow): Promise<ProcessingStatus> {
  const [docs, perDoc] = await Promise.all([
    db
      .select({ id: documents.id, fileName: documents.fileName, kind: documents.kind, status: documents.status, error: documents.error })
      .from(documents)
      .where(eq(documents.profileId, profile.id))
      .orderBy(asc(documents.createdAt)),
    db.select({ documentId: facts.documentId, n: count() }).from(facts).where(eq(facts.profileId, profile.id)).groupBy(facts.documentId),
  ]);
  const allDone = docs.length > 0 && docs.every((doc) => doc.status === "extracted" || doc.status === "failed");

  return {
    profileId: profile.id,
    consolidating: profile.status === "processing" && allDone,
    ready: profile.status === "needs_review" || profile.status === "live",
    documents: docs.map((doc) => ({
      id: doc.id,
      fileName: doc.fileName,
      kind: doc.kind,
      status: doc.status,
      message:
        doc.status === "failed" && doc.error
          ? doc.error
          : statusMessage(doc.status, doc.kind, perDoc.find((item) => item.documentId === doc.id)?.n ?? 0),
    })),
  };
}

export async function getReview(profileId: string): Promise<ReviewPayload | null> {
  const user = await requireUser();
  const profile = await findOwnedProfile(user.id, profileId);
  if (!profile) return null;

  const [pfRows, factRows, docRows, alertRows] = await Promise.all([
    db.select().from(profileFacts).where(eq(profileFacts.profileId, profileId)).orderBy(asc(profileFacts.createdAt)),
    db.select().from(facts).where(eq(facts.profileId, profileId)),
    db.select().from(documents).where(eq(documents.profileId, profileId)),
    db.select().from(alerts).where(and(eq(alerts.profileId, profileId), isNull(alerts.dismissedAt))),
  ]);
  const factById = new Map(factRows.map((row) => [row.id, row]));
  const docById = new Map(docRows.map((row) => [row.id, row]));
  const sourceOf = (factId: string): FactSource | null => {
    const fact = factById.get(factId);
    const doc = fact && docById.get(fact.documentId);
    return fact && doc ? toFactSource(fact, doc) : null;
  };

  return {
    profile: toProfile(profile),
    facts: pfRows
      .filter((row) => !isConflictFact(row))
      .map(
        (row): ReviewFact => ({
          ...toProfileFact(row),
          sources: row.sourceFactIds.map(sourceOf).filter((source): source is FactSource => source !== null),
        }),
      ),
    conflicts: pfRows.filter(isConflictFact).map((row) => toConflict(row, factById, sourceOf)),
    alerts: alertRows.map(toAlert),
  };
}

export async function getCard(profileId: string): Promise<EmergencyCard | null> {
  const user = await requireUser();
  if (!(await findOwnedProfile(user.id, profileId))) return null;
  const [card] = await db.select().from(cards).where(eq(cards.profileId, profileId)).limit(1);
  if (!card) return null;
  const views = await db.select().from(cardViews).where(eq(cardViews.cardId, card.id)).orderBy(desc(cardViews.viewedAt)).limit(10);
  return {
    id: card.id,
    profileId: card.profileId,
    token: card.token,
    snapshot: card.snapshot,
    publishedAt: card.publishedAt.toISOString(),
    revokedAt: null,
    views: views.map((view) => ({ id: view.id, cardId: view.cardId, viewedAt: view.viewedAt.toISOString(), uaFamily: view.uaFamily })),
  };
}

export async function getContacts(profileId: string): Promise<EmergencyContact[]> {
  const user = await requireUser();
  if (!(await findOwnedProfile(user.id, profileId))) return [];
  return db.select().from(emergencyContacts).where(eq(emergencyContacts.profileId, profileId)).orderBy(asc(emergencyContacts.sortOrder));
}

/** Public: frozen snapshot only, never live profile data. Logs a coarse view. */
export async function getErSnapshot(token: string) {
  if (!looksLikeShareToken(token)) return null;
  const [card] = await db.select({ id: cards.id, snapshot: cards.snapshot }).from(cards).where(eq(cards.token, token)).limit(1);
  if (!card) return null;
  const family = uaFamily((await headers()).get("user-agent"));
  after(async () => {
    await db.insert(cardViews).values({ cardId: card.id, uaFamily: family });
  });
  return card.snapshot;
}

// ── helpers ──────────────────────────────────────────────────────────────

export async function findOwnedDocument(userId: string, documentId: string): Promise<DocumentRow | null> {
  if (!isUuid(documentId)) return null;
  const [row] = await db
    .select({ document: documents })
    .from(documents)
    .innerJoin(profiles, eq(profiles.id, documents.profileId))
    .where(and(eq(documents.id, documentId), eq(profiles.userId, userId)))
    .limit(1);
  return row?.document ?? null;
}

/** Card (with its share URL) if the user owns it. For the export routes. */
export async function findOwnedCard(userId: string, cardId: string) {
  if (!isUuid(cardId)) return null;
  const [row] = await db
    .select({ card: cards })
    .from(cards)
    .innerJoin(profiles, eq(profiles.id, cards.profileId))
    .where(and(eq(cards.id, cardId), eq(profiles.userId, userId)))
    .limit(1);
  if (!row) return null;
  return { ...row.card, shareUrl: `${appOrigin().replace(/\/$/, "")}/e/${row.card.token}` };
}

/** Blood-group facts whose papers disagree are shown as conflicts, not as plain facts. */
export function isConflictFact(row: Pick<ProfileFactRow, "category" | "reviewReason">): boolean {
  return row.category === "blood_group" && row.reviewReason === "conflict";
}

function toConflict(
  row: ProfileFactRow,
  factById: Map<string, FactRow>,
  sourceOf: (factId: string) => FactSource | null,
): Conflict {
  const seen = new Set<string>();
  const options = row.sourceFactIds.flatMap((factId) => {
    const fact = factById.get(factId);
    if (!fact) return [];
    const value = canonicalBloodGroup(fact);
    if (seen.has(value)) return [];
    seen.add(value);
    const source = sourceOf(factId);
    return [{ factId, value, sourceLabel: source?.label ?? "Document", quote: fact.sourceQuote }];
  });
  return {
    id: row.id,
    profileId: row.profileId,
    category: row.category,
    isCritical: true,
    prompt: "Your papers show different blood groups. Which one is correct?",
    options,
    resolvedValue: row.reviewState === "confirmed" || row.reviewState === "edited" ? row.value : null,
  };
}

function toFactSource(fact: FactRow, doc: DocumentRow): FactSource {
  const label = sourceLabel(doc);
  const when = doc.docDate ? formatDate(doc.docDate).toUpperCase() : "UNDATED";
  return {
    factId: fact.id,
    documentId: doc.id,
    quote: fact.sourceQuote,
    bbox: fact.bbox,
    label,
    kind: doc.kind,
    fileUrl: doc.blobPathname && doc.kind !== "voice" ? fileUrl(doc.id) : null,
    alt: label,
    paper: {
      header: doc.kind === "voice" ? "VOICE NOTE" : `${(doc.doctor ?? doc.facility ?? "DOCUMENT").toUpperCase()} · ${when}`,
      meta: label,
      lines: [{ text: fact.sourceQuote, highlight: true }],
    },
  };
}

function sourceLabel(doc: DocumentRow): string {
  if (doc.kind === "voice") return "Voice note";
  const kind =
    doc.docType === "prescription"
      ? "Rx"
      : doc.docType === "lab_report"
        ? "Lab"
        : doc.docType === "discharge_summary"
          ? "Discharge"
          : doc.docType === "imaging"
            ? "Scan"
            : "Document";
  return `${kind} · ${doc.doctor ?? doc.facility ?? doc.fileName} · ${doc.docDate ? formatDate(doc.docDate) : "Undated"}`;
}

function fileUrl(documentId: string): string {
  return `/api/documents/${documentId}/file`;
}

function statusMessage(status: Document["status"], kind: Document["kind"], factCount: number): string {
  if (status === "extracting") {
    if (kind === "voice") return "Listening to the voice note…";
    if (kind === "pdf") return "Reading the report…";
    return "Reading handwriting…";
  }
  if (status === "extracted") return factCount === 1 ? "Found 1 fact" : `Found ${factCount} facts`;
  if (status === "failed") return "Couldn't read this page. Try a brighter photo.";
  return "Waiting to read";
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    fullName: row.fullName,
    dob: row.dob,
    sex: row.sex,
    relation: row.relation,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDocument(row: DocumentRow): Document {
  return {
    id: row.id,
    profileId: row.profileId,
    mimeType: row.mimeType,
    kind: row.kind,
    docType: row.docType,
    docDate: row.docDate,
    facility: row.facility,
    doctor: row.doctor,
    status: row.status,
    error: row.error,
    fileName: row.fileName,
  };
}

function toProfileFact(row: ProfileFactRow): ProfileFact {
  return {
    id: row.id,
    profileId: row.profileId,
    category: row.category,
    value: row.value,
    normalized: row.normalized,
    isCritical: row.isCritical,
    reviewState: row.reviewState,
    reviewReason: row.reviewReason,
    sourceFactIds: row.sourceFactIds,
    supersededBy: row.supersededBy,
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
  };
}

function toAlert(row: typeof alerts.$inferSelect): Alert {
  return {
    id: row.id,
    profileId: row.profileId,
    type: row.type,
    severity: row.severity,
    origin: row.origin,
    title: row.title,
    detail: row.detail,
    factIds: row.factIds,
    dismissedAt: row.dismissedAt?.toISOString() ?? null,
  };
}
