import { z } from "zod";
import { docTypes, factCategories } from "@/lib/contracts/domain";

const text = () => z.string().nullable();

/** Fixed keys (not a free-form record) so Gemini's structured output stays predictable. */
export const NormalizedSchema = z.object({
  generic: text().describe("Medicines: generic name in lower case, e.g. 'clopidogrel'. Brand names expanded to generic."),
  brand: text().describe("Medicines: brand name exactly as written, e.g. 'Clopilet'."),
  strength: text().describe("Medicines: strength with unit, e.g. '75 mg'."),
  frequency: text().describe("Medicines: plain-English schedule, e.g. 'once daily', 'twice daily', 'at bedtime', 'as needed'."),
  criticalClass: z
    .enum(["anticoagulant", "antiplatelet", "insulin", "steroid"])
    .nullable()
    .describe("Medicines only, when the generic clearly belongs to one of these classes."),
  substance: text().describe("Allergies: the substance or drug group, e.g. 'sulfonamide', 'penicillin'."),
  abo: z.enum(["A", "B", "AB", "O"]).nullable().describe("Blood group ABO type."),
  rh: z.enum(["positive", "negative"]).nullable().describe("Blood group Rh factor."),
  analyte: text().describe("Lab results and vitals: test or measurement name, e.g. 'HbA1c', 'BP'."),
  result: text().describe("Lab results and vitals: the reading with unit, e.g. '7.4 %', '138/86 mmHg'."),
  device: text().describe("Implants and devices: device name, e.g. 'coronary stent'."),
  year: text().describe("Year of a procedure or implant, if written."),
});

export const BBoxSchema = z
  .object({
    page: z.int().min(1),
    ymin: z.number().min(0).max(1000),
    xmin: z.number().min(0).max(1000),
    ymax: z.number().min(0).max(1000),
    xmax: z.number().min(0).max(1000),
  })
  .describe("Box around the source text, normalised 0–1000. Page starts at 1.");

export const FactSchema = z.object({
  category: z.enum(factCategories),
  value: z.string().trim().min(1).describe("Short, human-readable fact in English, e.g. 'Clopidogrel 75 mg once daily'."),
  normalized: NormalizedSchema,
  sourceQuote: z.string().trim().min(1).describe("Verbatim text as written in the source. Required."),
  bbox: BBoxSchema.nullable().describe("Images and PDFs only. Null for audio or when unsure."),
  confidence: z.number().min(0).max(1).describe("0–1: how sure you are that you read this correctly."),
});

export const DocumentExtractionSchema = z.object({
  docType: z.enum(docTypes),
  docDate: z.string().nullable().describe("Date written on the document, YYYY-MM-DD. Null if not written."),
  facility: z.string().nullable(),
  doctor: z.string().nullable(),
  language: z.array(z.string()).describe("Languages/scripts present, e.g. ['English', 'Hindi']."),
  facts: z.array(FactSchema),
});

export type ExtractedFact = z.infer<typeof FactSchema>;

/** Envelope check only; each fact is validated separately so one bad fact doesn't sink the document. */
export const ExtractionEnvelopeSchema = DocumentExtractionSchema.extend({ facts: z.array(z.unknown()) });

/** Lenient per-fact parse: a bad box or a stray normalised field is dropped, not the fact. */
export const ParsedFactSchema = FactSchema.extend({
  bbox: BBoxSchema.nullable().catch(null),
  normalized: NormalizedSchema.partial().catch({}),
});

export const AiInteractionsSchema = z.object({
  interactions: z.array(
    z.object({
      drugA: z.string().describe("Generic name exactly as given in the input list."),
      drugB: z.string().describe("Generic name exactly as given in the input list."),
      title: z.string().describe("Short title, e.g. 'Drug A + Drug B'."),
      detail: z.string().describe("One sentence stating the risk. No treatment advice."),
    }),
  ),
});

export type CleanFact = Omit<ExtractedFact, "normalized"> & {
  normalized: Record<string, string>;
  source: "document" | "voice";
};

/**
 * Hallucination guard: keep only facts that validate (non-empty sourceQuote included).
 * Voice facts are capped at 0.6 confidence so they always go to review.
 */
export function cleanExtractedFacts(rawFacts: unknown[], isVoice: boolean): CleanFact[] {
  return rawFacts.flatMap((raw) => {
    const parsed = ParsedFactSchema.safeParse(raw);
    if (!parsed.success) return [];
    const fact = parsed.data;
    const normalized = Object.fromEntries(
      Object.entries(fact.normalized).filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== ""),
    );
    return [
      {
        ...fact,
        normalized,
        bbox: isVoice ? null : fact.bbox,
        confidence: isVoice ? Math.min(fact.confidence, 0.6) : fact.confidence,
        source: isVoice ? ("voice" as const) : ("document" as const),
      },
    ];
  });
}

/** A real calendar date in YYYY-MM-DD, else null. */
export function isoDateOrNull(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : null;
}

/** JSON schema for Gemini's `responseJsonSchema`, without the `$schema` marker. */
export function geminiJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  return rest;
}
