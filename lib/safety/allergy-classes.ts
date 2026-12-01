import { drugClasses } from "@/lib/safety/interaction-rules";

export type AllergyClass = {
  name: string;
  /** Words in an allergy fact that put it in this class (generics and common Indian brands). */
  allergyTerms: readonly string[];
  /** Generics that belong to this class. */
  drugs: readonly string[];
};

export const allergyClasses: AllergyClass[] = [
  {
    name: "Sulfa",
    allergyTerms: ["sulfa", "sulpha", "sulfonamide", "sulphonamide", "septran", "bactrim", "cotrimoxazole", "co-trimoxazole"],
    drugs: ["sulfamethoxazole", "sulfadiazine", "sulfasalazine", "cotrimoxazole", "co-trimoxazole"],
  },
  {
    name: "Penicillin",
    allergyTerms: ["penicillin", "amoxicillin", "amoxycillin", "ampicillin", "augmentin", "beta-lactam", "beta lactam"],
    drugs: ["penicillin", "amoxicillin", "amoxycillin", "ampicillin", "cloxacillin", "flucloxacillin", "piperacillin"],
  },
  {
    name: "NSAID",
    allergyTerms: ["nsaid", "aspirin", "ibuprofen", "diclofenac", "naproxen", "brufen", "voveran", "combiflam", "disprin"],
    drugs: [...drugClasses.nsaid, "aspirin"],
  },
];

/** Classes an allergy text belongs to, e.g. "Allergic to sulfa drugs" → [Sulfa]. */
export function classesForAllergy(text: string): AllergyClass[] {
  const lower = text.toLowerCase();
  return allergyClasses.filter((group) => group.allergyTerms.some((term) => lower.includes(term)));
}
