import type { Alert } from "@/lib/contracts/domain";
import { classesForAllergy } from "@/lib/safety/allergy-classes";
import { drugClasses, genericMatches, interactionRules } from "@/lib/safety/interaction-rules";

export type SafetyMed = { id: string; generic: string; prescriber: string | null };
export type SafetyAllergy = { id: string; text: string };
export type AlertDraft = Pick<Alert, "type" | "severity" | "origin" | "title" | "detail" | "factIds">;

export type CriticalClass = "anticoagulant" | "antiplatelet" | "insulin" | "steroid";

/** Deterministic critical class for a generic, or null. */
export function criticalClassOf(generic: string): CriticalClass | null {
  const classes: CriticalClass[] = ["anticoagulant", "antiplatelet", "insulin", "steroid"];
  return classes.find((name) => drugClasses[name].some((term) => genericMatches(generic, term))) ?? null;
}

export function criticalLabelOf(criticalClass: string | undefined | null): string | undefined {
  if (criticalClass === "anticoagulant" || criticalClass === "antiplatelet") return "Blood thinner";
  if (criticalClass === "insulin") return "Insulin";
  if (criticalClass === "steroid") return "Steroid";
  return undefined;
}

export function checkInteractions(meds: SafetyMed[]): AlertDraft[] {
  const alerts: AlertDraft[] = [];
  for (const rule of interactionRules) {
    const left = meds.filter((med) => rule.a.some((term) => genericMatches(med.generic, term)));
    const right = meds.filter((med) => rule.b.some((term) => genericMatches(med.generic, term)));
    for (const a of left) {
      for (const b of right) {
        if (a.id === b.id) continue;
        alerts.push({
          type: "interaction",
          severity: "high",
          origin: "rule",
          title: `${capitalize(a.generic)} + ${capitalize(b.generic)}`,
          detail: `${rule.detail}${prescriberNote(a, b)} Ask the prescribing doctor whether both are still needed.`,
          factIds: [a.id, b.id],
        });
      }
    }
  }
  return alerts;
}

export function checkAllergyConflicts(meds: SafetyMed[], allergies: SafetyAllergy[]): AlertDraft[] {
  const alerts: AlertDraft[] = [];
  for (const allergy of allergies) {
    for (const group of classesForAllergy(allergy.text)) {
      for (const med of meds) {
        if (!group.drugs.some((term) => genericMatches(med.generic, term))) continue;
        alerts.push({
          type: "allergy_conflict",
          severity: "high",
          origin: "rule",
          title: `${group.name} allergy + ${capitalize(med.generic)}`,
          detail: `${capitalize(med.generic)} is in the ${group.name.toLowerCase()} group, and an allergy to this group is recorded. Ask the prescribing doctor before it is taken.`,
          factIds: [allergy.id, med.id],
        });
      }
    }
  }
  return alerts;
}

function prescriberNote(a: SafetyMed, b: SafetyMed): string {
  if (a.prescriber && b.prescriber && a.prescriber !== b.prescriber) {
    return ` They were prescribed by different doctors (${a.prescriber}, ${b.prescriber}).`;
  }
  return "";
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
