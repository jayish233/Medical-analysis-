import type { FactCategory, ReviewReason, ReviewState } from "@/lib/contracts/domain";
import { type AlertDraft, criticalClassOf } from "@/lib/safety/check";

/** A per-document fact plus the document context the merge needs. */
export type MergeInput = {
  id: string;
  category: FactCategory;
  value: string;
  normalized: Record<string, string> | null;
  confidence: number;
  source: "document" | "voice";
  docDate: string | null;
};

export type MergedFact = {
  id: string;
  category: FactCategory;
  value: string;
  normalized: Record<string, string>;
  isCritical: boolean;
  reviewState: ReviewState;
  reviewReason: ReviewReason | null;
  sourceFactIds: string[];
  confirmedAt: Date | null;
};

export const REVIEW_CONFIDENCE = 0.75;

/** Same real-world fact across documents → same key. */
export function mergeKey(fact: Pick<MergeInput, "category" | "value" | "normalized">): string {
  const n = fact.normalized ?? {};
  const pick = (field: string | undefined) => (field ?? fact.value).toLowerCase().replace(/\s+/g, " ").trim();
  switch (fact.category) {
    case "blood_group":
      return "blood_group";
    case "medication":
      return `medication:${pick(n.generic)}`;
    case "allergy":
      return `allergy:${pick(n.substance)}`;
    case "lab_result":
    case "vital":
      return `${fact.category}:${pick(n.analyte)}`;
    case "implant_device":
      return `implant_device:${pick(n.device)}`;
    default:
      return `${fact.category}:${pick(undefined)}`;
  }
}

/** "B positive", "b +ve", {abo:B, rh:positive} → "B+". Unparseable values are returned trimmed. */
export function canonicalBloodGroup(fact: Pick<MergeInput, "value" | "normalized">): string {
  const n = fact.normalized ?? {};
  if (n.abo && n.rh) return `${n.abo.toUpperCase()}${n.rh.toLowerCase().startsWith("pos") ? "+" : "-"}`;
  const match = fact.value.toUpperCase().match(/\b(AB|A|B|O)\s*(\+|-|POS|NEG|\+VE|-VE)/);
  if (!match) return fact.value.trim();
  return `${match[1]}${match[2].startsWith("+") || match[2].startsWith("POS") ? "+" : "-"}`;
}

/** Documents beat voice notes; newer beats older; then more confident first. */
function byAuthority(a: MergeInput, b: MergeInput): number {
  if (a.source !== b.source) return a.source === "document" ? -1 : 1;
  if (a.docDate !== b.docDate) {
    if (!a.docDate) return 1;
    if (!b.docDate) return -1;
    return a.docDate < b.docDate ? 1 : -1;
  }
  return b.confidence - a.confidence;
}

function isCriticalFact(category: FactCategory, normalized: Record<string, string>): boolean {
  if (category === "allergy" || category === "blood_group" || category === "implant_device") return true;
  return category === "medication" && Boolean(normalized.criticalClass);
}

function strengthOf(fact: MergeInput): string | null {
  return fact.normalized?.strength?.toLowerCase().replace(/\s+/g, "") ?? null;
}

/**
 * Group per-document facts into user-facing facts, pick the most authoritative value,
 * detect conflicts and set review flags. Deterministic.
 */
export function mergeFacts(input: MergeInput[], newId: () => string = () => crypto.randomUUID()): MergedFact[] {
  const groups = new Map<string, MergeInput[]>();
  for (const fact of input) {
    const key = mergeKey(fact);
    groups.set(key, [...(groups.get(key) ?? []), fact]);
  }

  return [...groups.values()].map((group) => {
    const sorted = [...group].sort(byAuthority);
    const top = sorted[0];
    const normalized = { ...(top.normalized ?? {}) };
    if (top.category === "medication") {
      const deterministic = criticalClassOf(normalized.generic ?? top.value);
      if (deterministic) normalized.criticalClass = deterministic;
    }

    let conflict = false;
    let value = top.value;
    if (top.category === "blood_group") {
      value = canonicalBloodGroup(top);
      conflict = new Set(group.map(canonicalBloodGroup)).size > 1;
    } else if (top.category === "medication") {
      const strengths = new Set(group.filter((fact) => fact.source === "document").map(strengthOf).filter(Boolean));
      conflict = strengths.size > 1;
    }

    const isCritical = isCriticalFact(top.category, normalized);
    const documentFacts = group.filter((fact) => fact.source === "document");
    const bestConfidence = Math.max(...group.map((fact) => fact.confidence));
    const reviewReason: ReviewReason | null = conflict
      ? "conflict"
      : documentFacts.length === 0
        ? "voice_source"
        : isCritical
          ? "critical"
          : bestConfidence < REVIEW_CONFIDENCE
            ? "low_confidence"
            : null;

    return {
      id: newId(),
      category: top.category,
      value,
      normalized,
      isCritical,
      reviewState: reviewReason ? "needs_review" : "auto_ok",
      reviewReason,
      sourceFactIds: sorted.map((fact) => fact.id),
      confirmedAt: null,
    };
  });
}

export type PreviousReview = Pick<MergedFact, "category" | "value" | "reviewState" | "reviewReason" | "sourceFactIds" | "confirmedAt">;

/**
 * Keep the user's earlier decision when re-consolidating, but only if no new
 * evidence arrived for that fact. New evidence means it is reviewed again.
 */
export function carryOverReview(merged: MergedFact[], previous: PreviousReview[]): MergedFact[] {
  return merged.map((fact) => {
    const prior = previous.find(
      (old) =>
        old.category === fact.category &&
        ["confirmed", "edited", "rejected"].includes(old.reviewState) &&
        fact.sourceFactIds.every((id) => old.sourceFactIds.includes(id)),
    );
    if (!prior) return fact;
    return { ...fact, value: prior.value, reviewState: prior.reviewState, confirmedAt: prior.confirmedAt };
  });
}

/** Same generic prescribed under two different brands. */
export function duplicateAlerts(merged: MergedFact[], input: MergeInput[]): AlertDraft[] {
  return merged.flatMap((fact) => {
    if (fact.category !== "medication") return [];
    const brands = new Map<string, string>();
    for (const source of input.filter((item) => fact.sourceFactIds.includes(item.id))) {
      const brand = source.normalized?.brand;
      if (brand) brands.set(brand.toLowerCase(), brand);
    }
    if (brands.size < 2) return [];
    const generic = fact.normalized.generic ?? fact.value;
    return [
      {
        type: "duplicate" as const,
        severity: "medium" as const,
        origin: "rule" as const,
        title: `Same medicine, ${brands.size} brands`,
        detail: `${[...brands.values()].join(" and ")} are both ${generic}. Ask the prescribing doctor whether both are meant to be taken.`,
        factIds: [fact.id],
      },
    ];
  });
}
