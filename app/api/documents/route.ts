import { and, count, eq, gt } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { extractDocument } from "@/lib/ai/extract";
import { currentUser, findOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { documents, profiles } from "@/lib/db/schema";
import { errorLabel } from "@/lib/log";
import { MAX_UPLOAD_BYTES, sniffFile, storeFile } from "@/lib/storage";

// Extraction runs in after() and shares this budget.
export const maxDuration = 60;

const DAILY_LIMIT = 100;

const uploadSchema = z.object({
  profileId: z.uuid(),
  file: z.instanceof(File),
});

/**
 * POST multipart/form-data { profileId, file } — one file per request so each
 * document is extracted in its own invocation (parallel, independent failures).
 * Responds 201 { id, fileName, kind, status }.
 */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const parsed = uploadSchema.safeParse({ profileId: form?.get("profileId"), file: form?.get("file") });
  if (!parsed.success) return Response.json({ error: "Send a profileId and one file" }, { status: 400 });
  const { profileId, file } = parsed.data;

  const profile = await findOwnedProfile(user.id, profileId);
  if (!profile) return Response.json({ error: "Profile not found" }, { status: 404 });
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return Response.json({ error: `${file.name} must be under 10 MB` }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = sniffFile(bytes);
  if (!detected) return Response.json({ error: "Use JPG, PNG, WebP, HEIC, PDF or an audio note" }, { status: 415 });

  const [today] = await db
    .select({ n: count() })
    .from(documents)
    .innerJoin(profiles, eq(profiles.id, documents.profileId))
    .where(and(eq(profiles.userId, user.id), gt(documents.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))));
  if ((today?.n ?? 0) >= DAILY_LIMIT) {
    return Response.json({ error: "Daily upload limit reached. Try again tomorrow." }, { status: 429 });
  }

  let blobPathname: string;
  try {
    blobPathname = await storeFile(profileId, bytes, detected.mimeType);
  } catch (error) {
    console.error(JSON.stringify({ event: "upload_store_failed", profileId, error: errorLabel(error) }));
    return Response.json({ error: "We couldn't save the file to storage. Please try again later." }, { status: 503 });
  }
  const [doc] = await db
    .insert(documents)
    .values({
      profileId,
      blobPathname,
      fileName: file.name.slice(0, 200) || "document",
      mimeType: detected.mimeType,
      kind: detected.kind,
    })
    .returning({ id: documents.id, fileName: documents.fileName, kind: documents.kind, status: documents.status });
  await db
    .update(profiles)
    .set({ status: "processing", consolidationStartedAt: null, updatedAt: new Date() })
    .where(eq(profiles.id, profileId));

  after(() => extractDocument(doc.id));
  return Response.json(doc, { status: 201 });
}
