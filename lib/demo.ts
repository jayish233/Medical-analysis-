import { consolidateProfile } from "@/lib/ai/consolidate";
import { db } from "@/lib/db";
import { documents, emergencyContacts, facts, profiles } from "@/lib/db/schema";
import { rajeshContacts, rajeshDocuments, rajeshFacts, rajeshProfile } from "@/lib/fixtures/rajesh";

/**
 * Create the synthetic "Rajesh Kumar" demo profile for a user and run it through
 * the real merge + rule engine (no Gemini): clopidogrel + omeprazole alert and a
 * blood-group conflict. Seeded documents have no stored file.
 */
export async function seedDemoProfile(userId: string): Promise<string> {
  const person = rajeshProfile();
  const [profile] = await db
    .insert(profiles)
    .values({ userId, fullName: person.fullName, dob: person.dob, sex: person.sex, relation: person.relation, status: "processing" })
    .returning({ id: profiles.id });

  const docIds = new Map(rajeshDocuments().map((doc) => [doc.id, crypto.randomUUID()]));
  await db.batch([
    db.insert(documents).values(
      rajeshDocuments().map((doc) => ({
        id: docIds.get(doc.id),
        profileId: profile.id,
        blobPathname: null,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        kind: doc.kind,
        docType: doc.docType,
        docDate: doc.docDate,
        facility: doc.facility,
        doctor: doc.doctor,
        status: "extracted" as const,
      })),
    ),
    db.insert(facts).values(
      rajeshFacts().map((fact) => ({
        documentId: docIds.get(fact.documentId) ?? "",
        profileId: profile.id,
        category: fact.category,
        value: fact.value,
        normalized: fact.normalized,
        sourceQuote: fact.sourceQuote,
        bbox: fact.bbox,
        confidence: fact.confidence,
        source: fact.source,
      })),
    ),
    db.insert(emergencyContacts).values(
      rajeshContacts().map((contact) => ({
        profileId: profile.id,
        name: contact.name,
        relation: contact.relation,
        phone: contact.phone,
        sortOrder: contact.sortOrder,
      })),
    ),
  ]);

  await consolidateProfile(profile.id, { ai: false });
  return profile.id;
}
