import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { generateJson, requiredEnv } from "@/lib/ai/client";
import { carryOverReview, duplicateAlerts, type MergedFact, mergeFacts } from "@/lib/ai/merge";
import { interactionsSystemPrompt } from "@/lib/ai/prompts";
import { AiInteractionsSchema, geminiJsonSchema } from "@/lib/ai/schemas";
import { db } from "@/lib/db";
import { errorLabel } from "@/lib/log";
import { alerts, cards, documents, facts, profileFacts, profiles } from "@/lib/db/schema";
import { type AlertDraft, checkAllergyConflicts, checkInteractions, type SafetyMed } from "@/lib/safety/check";
import { genericMatches } from "@/lib/safety/interaction-rules";

/**
 * Rebuild a profile's user-facing facts and alerts from its extracted facts.
 * `ai: false` skips the Gemini cross-check (seed data, or when Gemini is unavailable).
 */
export async function consolidateProfile(profileId: string, options: { ai: boolean }): Promise<void> {
  const started = Date.now();
  const rows = await db
    .select({
      id: facts.id,
      category: facts.category,
      value: facts.value,
      normalized: facts.normalized,
      confidence: facts.confidence,
      source: facts.source,
      docDate: documents.docDate,
      doctor: documents.doctor,
    })
    .from(facts)
    .innerJoin(documents, eq(documents.id, facts.documentId))
    .where(and(eq(facts.profileId, profileId), eq(documents.status, "extracted")));

  const previous = await db.select().from(profileFacts).where(eq(profileFacts.profileId, profileId));
  const merged = carryOverReview(mergeFacts(rows), previous);

  const live = merged.filter((fact) => fact.reviewState !== "rejected");
  const doctorOf = new Map(rows.map((row) => [row.id, row.doctor]));
  const meds: SafetyMed[] = live
    .filter((fact) => fact.category === "medication")
    .map((fact) => ({
      id: fact.id,
      generic: fact.normalized.generic ?? fact.value,
      prescriber: doctorOf.get(fact.sourceFactIds[0]) ?? null,
    }));
  const allergies = live.filter((fact) => fact.category === "allergy").map((fact) => ({ id: fact.id, text: `${fact.value} ${fact.normalized.substance ?? ""}` }));

  const ruleAlerts = [...checkInteractions(meds), ...checkAllergyConflicts(meds, allergies), ...duplicateAlerts(live, rows)];
  const aiAlerts = options.ai ? await aiInteractionAlerts(profileId, meds, ruleAlerts) : [];

  const [card] = await db.select({ id: cards.id }).from(cards).where(eq(cards.profileId, profileId)).limit(1);
  const [pending] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.profileId, profileId), inArray(documents.status, ["uploaded", "extracting"])))
    .limit(1);
  const status = pending ? "processing" : statusAfterMerge(merged, Boolean(card));
  const alertRows = [...ruleAlerts, ...aiAlerts].map((alert) => ({ ...alert, profileId }));

  await db.batch([
    db.delete(profileFacts).where(eq(profileFacts.profileId, profileId)),
    db.delete(alerts).where(eq(alerts.profileId, profileId)),
    ...(merged.length > 0 ? [db.insert(profileFacts).values(merged.map((fact) => ({ ...fact, profileId })))] : []),
    ...(alertRows.length > 0 ? [db.insert(alerts).values(alertRows)] : []),
    db.update(profiles).set({ status, consolidationStartedAt: null, updatedAt: new Date() }).where(eq(profiles.id, profileId)),
  ]);

  console.info(
    JSON.stringify({
      event: "consolidated",
      profileId,
      facts: merged.length,
      ruleAlerts: ruleAlerts.length,
      aiAlerts: aiAlerts.length,
      ms: Date.now() - started,
    }),
  );
}

function statusAfterMerge(merged: MergedFact[], hasCard: boolean) {
  const open = merged.some((fact) => fact.reviewState === "needs_review");
  return hasCard && !open ? ("live" as const) : ("needs_review" as const);
}

/**
 * Gemini cross-check for interactions the rule table doesn't cover.
 * Labelled origin 'ai', never 'high' (high comes from rules only). Failure is non-fatal.
 */
async function aiInteractionAlerts(profileId: string, meds: SafetyMed[], ruleAlerts: AlertDraft[]): Promise<AlertDraft[]> {
  if (meds.length < 2) return [];
  try {
    const generics = [...new Set(meds.map((med) => med.generic.toLowerCase()))];
    const result = await generateJson({
      model: requiredEnv("GEMINI_MODEL_REASON"),
      system: interactionsSystemPrompt,
      parts: [{ text: `Current medicines (generic names):\n${generics.map((name) => `- ${name}`).join("\n")}` }],
      jsonSchema: geminiJsonSchema(AiInteractionsSchema),
      envelope: AiInteractionsSchema,
      logContext: { profileId, step: "interactions" },
    });

    const covered = new Set(ruleAlerts.map((alert) => [...alert.factIds].sort().join("|")));
    return result.interactions.flatMap((item) => {
      const a = meds.find((med) => genericMatches(med.generic, item.drugA.toLowerCase()));
      const b = meds.find((med) => genericMatches(med.generic, item.drugB.toLowerCase()));
      if (!a || !b || a.id === b.id) return [];
      const factIds = [a.id, b.id];
      if (covered.has([...factIds].sort().join("|"))) return [];
      covered.add([...factIds].sort().join("|"));
      return [
        {
          type: "interaction" as const,
          severity: "medium" as const,
          origin: "ai" as const,
          title: item.title.slice(0, 120),
          detail: `${item.detail.slice(0, 400)} AI-suggested — verify with a doctor or pharmacist.`,
          factIds,
        },
      ];
    });
  } catch (error) {
    console.error(JSON.stringify({ event: "ai_interactions_failed", profileId, error: errorLabel(error) }));
    return [];
  }
}
