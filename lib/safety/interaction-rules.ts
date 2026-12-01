/**
 * Curated, deterministic high-severity interactions. Matching is by generic name
 * (lower-case, word match). AI suggestions never add to this table.
 * Wording states the risk only; it never recommends treatment.
 */

export const drugClasses = {
  anticoagulant: ["warfarin", "acenocoumarol", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "heparin", "enoxaparin"],
  antiplatelet: ["aspirin", "clopidogrel", "prasugrel", "ticagrelor"],
  nsaid: [
    "ibuprofen",
    "diclofenac",
    "naproxen",
    "aceclofenac",
    "etoricoxib",
    "mefenamic acid",
    "ketorolac",
    "piroxicam",
    "indomethacin",
    "celecoxib",
    "nimesulide",
  ],
  nitrate: ["nitroglycerin", "glyceryl trinitrate", "isosorbide mononitrate", "isosorbide dinitrate"],
  pde5Inhibitor: ["sildenafil", "tadalafil", "vardenafil"],
  insulin: ["insulin"],
  steroid: ["prednisolone", "prednisone", "methylprednisolone", "dexamethasone", "hydrocortisone", "deflazacort"],
} as const;

export type InteractionRule = {
  id: string;
  a: readonly string[];
  b: readonly string[];
  title: string;
  detail: string;
};

export const interactionRules: InteractionRule[] = [
  {
    id: "anticoagulant-nsaid",
    a: drugClasses.anticoagulant,
    b: drugClasses.nsaid,
    title: "Blood thinner + NSAID pain-killer",
    detail: "Taking an anticoagulant with an NSAID raises the risk of serious bleeding.",
  },
  {
    id: "anticoagulant-antiplatelet",
    a: drugClasses.anticoagulant,
    b: drugClasses.antiplatelet,
    title: "Anticoagulant + antiplatelet",
    detail: "Two kinds of blood thinner together raise the risk of serious bleeding.",
  },
  {
    id: "clopidogrel-ppi",
    a: ["clopidogrel"],
    b: ["omeprazole", "esomeprazole"],
    title: "Clopidogrel + omeprazole-type acid reducer",
    detail: "Omeprazole and esomeprazole can reduce how well clopidogrel works.",
  },
  {
    id: "nitrate-pde5",
    a: drugClasses.nitrate,
    b: drugClasses.pde5Inhibitor,
    title: "Nitrate + sildenafil-type medicine",
    detail: "Together these can cause a dangerous drop in blood pressure.",
  },
  {
    id: "metformin-contrast",
    a: ["metformin"],
    b: ["iodinated contrast", "iohexol", "iopamidol", "iodixanol"],
    title: "Metformin + iodinated contrast",
    detail: "Iodinated contrast with metformin carries a risk of lactic acidosis in some patients.",
  },
  {
    id: "methotrexate-trimethoprim",
    a: ["methotrexate"],
    b: ["trimethoprim", "co-trimoxazole", "cotrimoxazole"],
    title: "Methotrexate + trimethoprim",
    detail: "Trimethoprim can raise methotrexate levels and cause serious toxicity.",
  },
  {
    id: "statin-macrolide",
    a: ["simvastatin", "lovastatin"],
    b: ["clarithromycin", "erythromycin"],
    title: "Simvastatin + clarithromycin-type antibiotic",
    detail: "This combination raises the risk of severe muscle damage.",
  },
];

/** Word-level match so "insulin glargine" matches "insulin" but "aspirinx" doesn't match "aspirin". */
export function genericMatches(generic: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`).test(generic.toLowerCase());
}
