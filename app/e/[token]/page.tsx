import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ErView } from "@/components/er/er-view";
import { getErSnapshot } from "@/lib/data";

export const metadata: Metadata = {
  title: "Emergency info",
  robots: { index: false, follow: false },
};

export default function ErPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p className="p-6 text-er">Opening emergency info…</p>}>
      <ErContent params={params} />
    </Suspense>
  );
}

async function ErContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const snapshot = await getErSnapshot(token);
  if (!snapshot) notFound();
  return <ErView snapshot={snapshot} />;
}
