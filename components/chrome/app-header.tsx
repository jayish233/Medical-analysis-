"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const steps = [
  { id: "upload", label: "1 Upload", href: "upload" },
  { id: "processing", label: "2 Read", href: "processing" },
  { id: "review", label: "3 Verify", href: "review" },
  { id: "card", label: "4 Share", href: "card" },
] as const;

export function AppHeader({ initials }: { initials: string }) {
  const pathname = usePathname();
  const profileMatch = pathname.match(/^\/profiles\/([^/]+)(?:\/([^/]+))?/);
  const profileId = profileMatch?.[1];
  const segment = profileMatch?.[2];
  const onFlow = Boolean(profileId && segment && segment !== "settings");
  const stepIndex = steps.findIndex((step) => step.id === segment);

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-4 px-4 md:px-6">
        <Link href="/dashboard" className="font-display text-2xl text-ink">
          MediBridge
        </Link>
        {onFlow && profileId && segment !== "card" ? (
          <ol className="ml-auto flex flex-wrap justify-end gap-2" aria-label="Card progress">
            {steps.map((step, index) => {
              const done = stepIndex > index;
              const current = stepIndex === index;
              return (
                <li key={step.id}>
                  <Link
                    href={`/profiles/${profileId}/${step.href}`}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "inline-flex h-7 items-center rounded-full px-3 text-[13px] font-medium",
                      current && "bg-primary text-surface",
                      done && "bg-primary-soft text-primary-hover",
                      !current && !done && "bg-surface-muted text-ink-muted",
                    )}
                  >
                    {done ? step.label.replace(step.label, `${step.label} ✓`) : step.label}
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="ml-auto flex items-center gap-5">
            {segment !== "card" ? (
              <nav className="flex items-center gap-5 text-sm font-medium">
                <Link href="/dashboard" className={pathname === "/dashboard" ? "text-ink" : "text-ink-muted"}>
                  People
                </Link>
                <Link href="/profiles/11111111-1111-4111-8111-111111111111/card" className="text-ink-muted">
                  Cards
                </Link>
              </nav>
            ) : (
              <span className="inline-flex h-7 items-center gap-2 rounded-full bg-verified-soft px-3 text-[13px] font-semibold text-verified">
                <span className="size-1.5 rounded-full bg-verified" aria-hidden="true" />
                Card is live
              </span>
            )}
            <Link
              href="/settings"
              aria-label="Account menu"
              className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-primary-soft text-sm font-semibold text-primary"
            >
              {initials}
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
