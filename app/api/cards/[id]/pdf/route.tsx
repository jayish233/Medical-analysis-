import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { currentUser } from "@/lib/authz";
import type { CardSnapshot } from "@/lib/contracts/domain";
import { findOwnedCard } from "@/lib/data";
import { tokens } from "@/lib/design-tokens";
import { formatDate } from "@/lib/format";

/** Printable A6 card. Owner only. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const card = await findOwnedCard(user.id, (await context.params).id);
  if (!card) return new Response("Not found", { status: 404 });

  const qr = await QRCode.toDataURL(card.shareUrl, { errorCorrectionLevel: "M", margin: 1, width: 300 });
  const pdf = await renderToBuffer(<CardPdf snapshot={card.snapshot} qr={qr} />);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="medibridge-card.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}

const styles = StyleSheet.create({
  page: { padding: 18, fontSize: 8, color: tokens.ink, backgroundColor: tokens.surface },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  eyebrow: { fontSize: 6, letterSpacing: 1, color: tokens.inkMuted },
  name: { fontSize: 16, fontFamily: "Helvetica-Bold", marginTop: 2 },
  muted: { color: tokens.inkMuted },
  strip: { marginTop: 10, padding: 8, borderRadius: 4, backgroundColor: tokens.critical, color: tokens.surface, flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "50%", marginBottom: 5 },
  cellLabel: { fontSize: 5.5, letterSpacing: 0.8 },
  cellValue: { fontSize: 9, fontFamily: "Helvetica-Bold" },
  section: { marginTop: 8 },
  sectionTitle: { fontSize: 6, letterSpacing: 1, color: tokens.inkMuted, marginBottom: 2 },
  footer: { marginTop: 8, paddingTop: 5, borderTop: `0.5pt solid ${tokens.line}`, fontSize: 6, color: tokens.inkMuted },
});

function CardPdf({ snapshot: s, qr }: { snapshot: CardSnapshot; qr: string }) {
  const thinners = s.criticalMeds.filter((med) => med.criticalLabel === "Blood thinner");
  return (
    <Document title={`${s.name} — emergency card`}>
      <Page size="A6" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>EMERGENCY HEALTH CARD</Text>
            <Text style={styles.name}>{s.name}</Text>
            <Text style={styles.muted}>{[s.age, s.sex].filter((part) => part !== null).join(" · ")}</Text>
          </View>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          <Image src={qr} style={{ width: 64, height: 64 }} />
        </View>
        <View style={styles.strip}>
          <Cell label="ALLERGIES" value={s.allergies.join(", ") || "None listed"} />
          <Cell label="BLOOD THINNERS" value={thinners.map((med) => [med.generic, med.dose].filter(Boolean).join(" ")).join(", ") || "None listed"} />
          <Cell label="IMPLANTS" value={s.implants.join(", ") || "None listed"} />
          <Cell label="BLOOD GROUP" value={s.bloodGroup ?? "Unknown"} />
        </View>
        {s.medications.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CURRENT MEDICINES</Text>
            {s.medications.map((med) => (
              <Text key={`${med.generic}-${med.dose ?? ""}`}>
                {[med.generic, med.brand ? `(${med.brand})` : null, med.dose, med.frequency].filter(Boolean).join(" ")}
              </Text>
            ))}
          </View>
        ) : null}
        {s.conditions.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CONDITIONS</Text>
            <Text>{s.conditions.join(", ")}</Text>
          </View>
        ) : null}
        {s.contacts.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>EMERGENCY CONTACTS</Text>
            {s.contacts.map((contact) => (
              <Text key={contact.phone}>{`${contact.name} (${contact.relation}) ${contact.phone}`}</Text>
            ))}
          </View>
        ) : null}
        <Text style={styles.footer}>
          {`Scan for full emergency info · Verified by family ${formatDate(s.verifiedAt)}. Information is provided by the patient/family and AI-extracted; verify clinically.`}
        </Text>
      </Page>
    </Document>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellValue}>{value}</Text>
    </View>
  );
}
