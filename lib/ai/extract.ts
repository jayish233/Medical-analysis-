import "server-only";
import { and, eq, inArray, isNull, lt, or } from "drizzle-orm";
import { generateJson, requiredEnv } from "@/lib/ai/client";
import { documentInstruction, extractionSystemPrompt, voiceInstruction } from "@/lib/ai/prompts";
import {
  cleanExtractedFacts,
  DocumentExtractionSchema,
  ExtractionEnvelopeSchema,
  geminiJsonSchema,
  isoDateOrNull,
} from "@/lib/ai/schemas";
import { db } from "@/lib/db";
import { documents, facts } from "@/lib/db/schema";
import { errorLabel } from "@/lib/log";
import { readFileBytes } from "@/lib/storage";

/** Extraction older than this is treated as dead (killed function) and may be retried. */
export const STALE_EXTRACTION_MS = 3 * 60 * 1000;

/**
 * Extract one document. Idempotent: only runs if it can claim the row
 * (uploaded, or an extraction that went stale). Never throws.
 */
export async function extractDocument(documentId: string): Promise<void> {
  const started = Date.now();
  const staleBefore = new Date(Date.now() - STALE_EXTRACTION_MS);
  const [doc] = await db
    .update(documents)
    .set({ status: "extracting", extractionStartedAt: new Date(), error: null })
    .where(
      and(
        eq(documents.id, documentId),
        or(
          eq(documents.status, "uploaded"),
          and(eq(documents.status, "extracting"), or(isNull(documents.extractionStartedAt), lt(documents.extractionStartedAt, staleBefore))),
        ),
      ),
    )
    .returning();
  if (!doc) return;

  try {
    if (!doc.blobPathname) throw new Error("Document has no stored file");
    const bytes = await readFileBytes(doc.blobPathname);
    if (!bytes) throw new Error("Stored file is missing");

    const isVoice = doc.kind === "voice";
    const extraction = await generateJson({
      model: requiredEnv("GEMINI_MODEL_FAST"),
      system: extractionSystemPrompt,
      parts: [
        { inlineData: { mimeType: doc.mimeType, data: Buffer.from(bytes).toString("base64") } },
        { text: isVoice ? voiceInstruction : documentInstruction },
      ],
      jsonSchema: geminiJsonSchema(DocumentExtractionSchema),
      envelope: ExtractionEnvelopeSchema,
      logContext: { documentId: doc.id, profileId: doc.profileId },
    });

    const cleaned = cleanExtractedFacts(extraction.facts, isVoice);
    // Re-runs replace earlier facts for this document instead of duplicating them.
    await db.batch([
      db.delete(facts).where(eq(facts.documentId, doc.id)),
      ...(cleaned.length > 0
        ? [db.insert(facts).values(cleaned.map((fact) => ({ ...fact, documentId: doc.id, profileId: doc.profileId })))]
        : []),
      db
        .update(documents)
        .set({
          status: "extracted",
          docType: extraction.docType,
          docDate: isVoice ? null : isoDateOrNull(extraction.docDate),
          facility: extraction.facility,
          doctor: extraction.doctor,
          rawExtraction: extraction,
        })
        .where(eq(documents.id, doc.id)),
    ]);
    console.info(
      JSON.stringify({
        event: "extracted",
        documentId: doc.id,
        kept: cleaned.length,
        dropped: extraction.facts.length - cleaned.length,
        ms: Date.now() - started,
      }),
    );
  } catch (error) {
    console.error(JSON.stringify({ event: "extract_failed", documentId: doc.id, error: errorLabel(error), ms: Date.now() - started }));
    await db
      .update(documents)
      .set({ status: "failed", error: "We couldn't read this file. Try a brighter, flatter photo." })
      .where(eq(documents.id, doc.id));
  }
}

/** Documents that were never started or whose extraction died. */
export async function findStalledDocumentIds(profileId: string): Promise<string[]> {
  const staleBefore = new Date(Date.now() - STALE_EXTRACTION_MS);
  const rows = await db
    .select({ id: documents.id })
    .from(documents)
    .where(
      and(
        eq(documents.profileId, profileId),
        or(
          and(eq(documents.status, "uploaded"), lt(documents.createdAt, new Date(Date.now() - 15_000))),
          and(inArray(documents.status, ["extracting"]), lt(documents.extractionStartedAt, staleBefore)),
        ),
      ),
    );
  return rows.map((row) => row.id);
}
