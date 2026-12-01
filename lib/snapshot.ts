import type { CardMedication, CardSnapshot, ProfileFact, Sex } from "@/lib/contracts/domain";
import { ageFromDob, sexLabel } from "@/lib/format";
import { criticalLabelOf } from "@/lib/safety/check";

const frequencyWords: Record<string, string> = {
  od: "once daily",
  bd: "twice daily",
  bid: "twice daily",
  tds: "three times daily",
  tid: "three times daily",
  qid: "four times daily",
  hs: "at bedtime",
  sos: "as needed",
};

const MAX_LABS = 5;

export type SnapshotInput = {
  profile: { fullName: string; dob: string | null; sex: Sex | null };
  facts: Pick<ProfileFact, "category" | "value" | "normalized" | "reviewState">[];
  /** Latest document date per lab fact value, for the "recent labs" list. */
  labDates: Map<string, string | null>;
  contacts: { name: string; relation: string; phone: string }[];
  now: Date;
};

/**
 * Minimal ER payload. Only reviewed or auto-accepted facts; no documents, no images,
 * no date of birth (age only).
 */
export function buildSnapshot({ profile, facts, labDates, contacts, now }: SnapshotInput): CardSnapshot {
  const verified = facts.filter((fact) => fact.reviewState !== "needs_review" && fact.reviewState !== "rejected");
  const values = (category: ProfileFact["category"]) => verified.filter((fact) => fact.category === category);

  const medications: CardMedication[] = values("medication").map((fact) => {
    const n = fact.normalized ?? {};
    const generic = n.generic ? capitalize(n.generic) : fact.value;
    return dropEmpty({
      generic,
      brand: n.brand,
      dose: n.strength,
      frequency: n.frequency ? (frequencyWords[n.frequency.toLowerCase()] ?? n.frequency) : undefined,
      criticalLabel: criticalLabelOf(n.criticalClass),
    });
  });

  const labs = values("lab_result")
    .map((fact) => ({
      name: fact.normalized?.analyte ?? fact.value,
      value: fact.normalized?.result ?? fact.value,
      date: labDates.get(fact.value) ?? "",
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_LABS);

  return {
    name: profile.fullName,
    age: ageFromDob(profile.dob, now),
    sex: sexLabel(profile.sex),
    city: null,
    bloodGroup: values("blood_group")[0]?.value ?? null,
    allergies: values("allergy").map((fact) => fact.value),
    criticalMeds: medications.filter((med) => med.criticalLabel),
    medications,
    conditions: values("condition").map((fact) => fact.value),
    implants: values("implant_device").map((fact) => fact.value),
    labs,
    contacts,
    verifiedAt: now.toISOString(),
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function dropEmpty(med: CardMedication): CardMedication {
  return Object.fromEntries(Object.entries(med).filter(([, value]) => value !== undefined && value !== "")) as CardMedication;
}
