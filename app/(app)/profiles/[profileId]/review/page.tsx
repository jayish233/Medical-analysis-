import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewScreen } from "@/components/review/review-screen";
import { getReview } from "@/lib/data";
import { PROFILE_IDS } from "@/lib/fixtures/rajesh";

export function generateStaticParams() {
  return PROFILE_IDS.map((profileId) => ({ profileId }));
}

export const metadata = { title: "Review and verify" };

export default function ReviewPage({ params }: { params: Promise<{ profileId: string }> }) {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Loading the review…</p>}>
      <ReviewContent params={params} />
    </Suspense>
  );
}

async function ReviewContent({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const review = await getReview(profileId);
  if (!review) notFound();
  return <ReviewScreen initial={review} />;
}
