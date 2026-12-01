import { del, get, put } from "@vercel/blob";
import type { DocKind } from "@/lib/contracts/domain";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Detect the real file type from its first bytes. The browser-sent MIME type is
 * not trusted. Returns null for anything we don't accept.
 */
export function sniffFile(bytes: Uint8Array): { kind: DocKind; mimeType: string } | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  const startsWith = (...sig: number[]) => sig.every((byte, i) => bytes[i] === byte);

  if (ascii(0, 5) === "%PDF-") return { kind: "pdf", mimeType: "application/pdf" };
  if (startsWith(0xff, 0xd8, 0xff)) return { kind: "image", mimeType: "image/jpeg" };
  if (startsWith(0x89, 0x50, 0x4e, 0x47)) return { kind: "image", mimeType: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { kind: "image", mimeType: "image/webp" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return { kind: "voice", mimeType: "audio/wav" };
  if (ascii(0, 4) === "OggS") return { kind: "voice", mimeType: "audio/ogg" };
  if (startsWith(0x1a, 0x45, 0xdf, 0xa3)) return { kind: "voice", mimeType: "audio/webm" };
  if (ascii(0, 3) === "ID3" || startsWith(0xff, 0xfb)) return { kind: "voice", mimeType: "audio/mp3" };
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (["heic", "heix", "heim", "heis"].includes(brand)) return { kind: "image", mimeType: "image/heic" };
    if (["mif1", "msf1"].includes(brand)) return { kind: "image", mimeType: "image/heif" };
    if (brand.startsWith("M4A")) return { kind: "voice", mimeType: "audio/mp4" };
  }
  return null;
}

/** Store privately under a random pathname. The pathname never leaves the server. */
export async function storeFile(profileId: string, bytes: Uint8Array, mimeType: string): Promise<string> {
  const pathname = `profiles/${profileId}/${crypto.randomUUID()}`;
  await put(pathname, Buffer.from(bytes), { access: "private", contentType: mimeType, addRandomSuffix: false });
  return pathname;
}

export async function readFileStream(pathname: string): Promise<ReadableStream<Uint8Array> | null> {
  const result = await get(pathname, { access: "private", useCache: false });
  return result?.statusCode === 200 ? result.stream : null;
}

export async function readFileBytes(pathname: string): Promise<Uint8Array | null> {
  const stream = await readFileStream(pathname);
  if (!stream) return null;
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function deleteFiles(pathnames: string[]): Promise<void> {
  if (pathnames.length > 0) await del(pathnames);
}
