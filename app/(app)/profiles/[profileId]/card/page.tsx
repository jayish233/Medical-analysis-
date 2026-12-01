import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardScreen } from "@/components/card/card-screen";
import { getCard } from "@/lib/data";
import { PROFILE_IDS } from "@/lib/fixtures/rajesh";

export function generateStaticParams() {
  return PROFILE_IDS.map((profileId) => ({ profileId }));
}

export const metadata = { title: "Emergency card" };

export default function CardPage({ params }: { params: Promise<{ profileId: string }> }) {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Loading the card…</p>}>
      <CardContent params={params} />
    </Suspense>
  );
}

async function CardContent({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const card = await getCard(profileId);
  if (!card) notFound();
  return <CardScreen card={card} />;
}
