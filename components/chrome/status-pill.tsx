import type { ProfileStatus } from "@/lib/contracts/domain";
import { cn } from "@/lib/utils";

const labels: Record<ProfileStatus, string> = {
  draft: "Draft",
  processing: "Processing",
  needs_review: "Needs review",
  live: "Live",
};

export function StatusPill({
  status,
  needsReviewCount,
}: {
  status: ProfileStatus;
  needsReviewCount?: number;
}) {
  const label =
    status === "needs_review" && needsReviewCount
      ? `Needs review · ${needsReviewCount}`
      : labels[status];

  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-[13px] font-medium",
        status === "live" && "bg-verified-soft text-verified",
        status === "needs_review" && "bg-warning-soft text-warning",
        status === "processing" && "bg-primary-soft text-primary",
        status === "draft" && "bg-surface-muted text-ink-muted",
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          status === "live" && "bg-verified",
          status === "needs_review" && "bg-warning",
          status === "processing" && "bg-primary",
          status === "draft" && "bg-ink-muted",
        )}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
