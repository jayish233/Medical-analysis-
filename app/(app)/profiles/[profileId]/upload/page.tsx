import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UploadScreen } from "@/components/upload/upload-screen";
import { getProfile } from "@/lib/data";
import { PROFILE_IDS } from "@/lib/fixtures/rajesh";

export function generateStaticParams() {
  return PROFILE_IDS.map((profileId) => ({ profileId }));
}

export const metadata = { title: "Upload documents" };

export default function UploadPage({ params }: { params: Promise<{ profileId: string }> }) {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Loading documents…</p>}>
      <UploadContent params={params} />
    </Suspense>
  );
}

async function UploadContent({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const profile = await getProfile(profileId);
  if (!profile) notFound();
  return <UploadScreen profileId={profile.id} name={profile.fullName} />;
}
