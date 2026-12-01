import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile } from "@/lib/data";
import { PROFILE_IDS } from "@/lib/fixtures/rajesh";

export function generateStaticParams() {
  return PROFILE_IDS.map((profileId) => ({ profileId }));
}

export default function ProfilePage({ params }: { params: Promise<{ profileId: string }> }) {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Opening the profile…</p>}>
      <ProfileContent params={params} />
    </Suspense>
  );
}

async function ProfileContent({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const profile = await getProfile(profileId);
  if (!profile) notFound();
  if (profile.status === "live") redirect(`/profiles/${profileId}/card`);
  if (profile.status === "needs_review") redirect(`/profiles/${profileId}/review`);
  redirect(`/profiles/${profileId}/upload`);
  return null;
}
