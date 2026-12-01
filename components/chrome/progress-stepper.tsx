import Link from "next/link";
import { cn } from "@/lib/utils";

const steps = [
  { id: "upload", label: "Upload" },
  { id: "read", label: "Read" },
  { id: "verify", label: "Verify" },
  { id: "share", label: "Share" },
] as const;

export type FlowStep = (typeof steps)[number]["id"];

const hrefFor: Record<FlowStep, string> = {
  upload: "upload",
  read: "processing",
  verify: "review",
  share: "card",
};

export function ProgressStepper({
  current,
  profileId,
}: {
  current: FlowStep;
  profileId: string;
}) {
  const currentIndex = steps.findIndex((step) => step.id === current);

  return (
    <nav aria-label="Card progress" className="mb-8">
      <ol className="grid grid-cols-4 gap-2">
        {steps.map((step, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "upcoming";
          return (
            <li key={step.id}>
              <Link
                href={`/profiles/${profileId}/${hrefFor[step.id]}`}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-sm px-2 text-[13px] font-medium",
                  state === "current" && "bg-primary-soft text-primary",
                  state === "done" && "text-ink",
                  state === "upcoming" && "text-ink-muted",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full border text-xs",
                    state === "current" && "border-primary bg-primary text-surface",
                    state === "done" && "border-primary text-primary",
                    state === "upcoming" && "border-line",
                  )}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                {step.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
