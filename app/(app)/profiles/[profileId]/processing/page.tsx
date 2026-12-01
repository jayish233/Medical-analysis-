import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProcessingScreen } from "@/components/processing/processing-screen";
import { getProcessingStatus, getProfile } from "@/lib/data";
import { PROFILE_IDS } from "@/lib/fixtures/rajesh";

export function generateStaticParams() {
  return PROFILE_IDS.map((profileId) => ({ profileId }));
}

export const metadata = { title: "Reading documents" };

export default function ProcessingPage({ params }: { params: Promise<{ profileId: string }> }) {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Starting the read…</p>}>
      <ProcessingContent params={params} />
    </Suspense>
  );
}

async function ProcessingContent({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const profile = await getProfile(profileId);
  if (!profile) notFound();
  const initial = await getProcessingStatus(profileId, 0);
  return <ProcessingScreen profileId={profileId} initial={initial} />;
}
