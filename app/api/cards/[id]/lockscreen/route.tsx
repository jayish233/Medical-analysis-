import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { currentUser } from "@/lib/authz";
import type { CardSnapshot } from "@/lib/contracts/domain";
import { findOwnedCard } from "@/lib/data";
import { tokens } from "@/lib/design-tokens";

/** 1080×2340 lock-screen PNG: critical strip + QR. Owner only. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const card = await findOwnedCard(user.id, (await context.params).id);
  if (!card) return new Response("Not found", { status: 404 });

  const qr = await QRCode.toDataURL(card.shareUrl, { errorCorrectionLevel: "M", margin: 1, width: 560 });
  const s = card.snapshot;
  const contact = s.contacts[0];

  const image = new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: tokens.paper, color: tokens.ink, padding: "640px 72px 96px", fontSize: 40 }}>
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 4, color: tokens.inkMuted }}>EMERGENCY HEALTH INFO</div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, marginTop: 12 }}>{s.name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28, marginTop: 40, padding: 48, borderRadius: 32, background: tokens.critical, color: tokens.surface }}>
          {criticalRows(s).map(([label, value]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 26, letterSpacing: 3, opacity: 0.85 }}>{label}</div>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>{value}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 40, marginTop: 48 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
          <img src={qr} width={300} height={300} alt="" style={{ borderRadius: 24, background: tokens.surface }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", fontWeight: 700 }}>Scan for full info</div>
            {contact ? <div style={{ display: "flex", color: tokens.inkMuted }}>{`Call ${contact.name} (${contact.relation})`}</div> : null}
            {contact ? <div style={{ display: "flex", fontWeight: 700 }}>{contact.phone}</div> : null}
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 2340 },
  );
  image.headers.set("Cache-Control", "private, no-store");
  image.headers.set("Content-Disposition", 'attachment; filename="lock-screen.png"');
  return image;
}

function criticalRows(s: CardSnapshot): [string, string][] {
  return [
    ["ALLERGIES", s.allergies.join(", ") || "None listed"],
    [
      "BLOOD THINNERS",
      s.criticalMeds
        .filter((med) => med.criticalLabel === "Blood thinner")
        .map((med) => [med.generic, med.dose].filter(Boolean).join(" "))
        .join(", ") || "None listed",
    ],
    ["IMPLANTS", s.implants.join(", ") || "None listed"],
    ["BLOOD GROUP", s.bloodGroup ?? "Unknown"],
  ];
}
