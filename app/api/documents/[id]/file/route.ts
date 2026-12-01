import { currentUser } from "@/lib/authz";
import { findOwnedDocument } from "@/lib/data";
import { readFileStream } from "@/lib/storage";

/** Authenticated file proxy. Blob URLs and pathnames never reach the client. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await context.params;
  const doc = await findOwnedDocument(user.id, id);
  const stream = doc?.blobPathname ? await readFileStream(doc.blobPathname) : null;
  if (!doc || !stream) return new Response("Not found", { status: 404 });

  return new Response(stream, {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Neutralise any active content if a file is ever opened directly.
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; media-src 'self'; object-src 'self'",
    },
  });
}
