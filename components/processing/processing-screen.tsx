"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ProcessingStatus } from "@/lib/contracts/domain";
import { pollProcessingStatus } from "@/lib/data/actions";
import { cn } from "@/lib/utils";

export function ProcessingScreen({
  profileId,
  initial,
}: {
  profileId: string;
  initial: ProcessingStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (status.ready) {
      const timeout = window.setTimeout(() => router.push(`/profiles/${profileId}/review`), 700);
      return () => window.clearTimeout(timeout);
    }
    const timeout = window.setTimeout(() => {
      // A failed poll must not stop the loop, so the tick advances either way.
      void pollProcessingStatus(profileId, tick + 1)
        .then(setStatus)
        .catch(() => undefined)
        .finally(() => setTick((current) => current + 1));
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [profileId, router, status.ready, tick]);

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-10 md:px-6">
      <h1 className="font-display text-[44px] leading-none font-normal">Reading the documents</h1>
      <p className="mt-2 mb-8 text-ink-muted">Each file is read on its own. A page we can&apos;t read won&apos;t block the others.</p>
      {status.documents.length === 0 && !status.consolidating && !status.ready ? (
        <p className="text-ink-muted">
          No documents have been uploaded for this person yet.{" "}
          <a href={`/profiles/${profileId}/upload`} className="font-medium text-primary underline">
            Add documents
          </a>
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {status.documents.map((document) => (
          <li
            key={document.id}
            className={cn(
              "flex items-center gap-4 rounded-lg border border-line bg-surface px-4 py-3",
              document.status === "extracting" && "shimmer",
            )}
          >
            <StatusRing status={document.status} />
            <div>
              <div className="font-medium">{document.fileName}</div>
              <p className="text-sm text-ink-muted">{document.message}</p>
            </div>
          </li>
        ))}
      </ul>
      {status.consolidating || status.ready ? (
        <p className="mt-6 text-sm font-medium text-primary">Cross-checking medicines across doctors…</p>
      ) : null}
    </main>
  );
}

function StatusRing({ status }: { status: ProcessingStatus["documents"][number]["status"] }) {
  const label =
    status === "extracted" ? "Done" : status === "extracting" ? "Reading" : status === "failed" ? "Failed" : "Waiting";
  return (
    <span
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-semibold",
        status === "extracted" && "border-verified text-verified",
        status === "extracting" && "border-primary text-primary",
        status === "failed" && "border-warning text-warning",
        status === "uploaded" && "border-line text-ink-muted",
      )}
    >
      {label}
    </span>
  );
}
