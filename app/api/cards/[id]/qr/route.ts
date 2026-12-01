import QRCode from "qrcode";
import { currentUser } from "@/lib/authz";
import { findOwnedCard } from "@/lib/data";

/** QR (SVG) encoding the card's current ER Mode link. Owner only. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const card = await findOwnedCard(user.id, (await context.params).id);
  if (!card) return new Response("Not found", { status: 404 });

  const svg = await QRCode.toString(card.shareUrl, { type: "svg", errorCorrectionLevel: "M", margin: 1 });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, no-store" } });
}
