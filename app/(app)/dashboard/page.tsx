import { revalidatePath } from "next/cache";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { listProfiles } from "@/lib/data";
import { restoreSampleProfiles } from "@/lib/data/actions";
import { initials, relationLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Your people" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Loading your people…</p>}>
      <People />
    </Suspense>
  );
}

async function People() {
  const profiles = await listProfiles();

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-12 md:px-6">
      <div className="mb-8 flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[44px] leading-none font-normal">Your people</h1>
          <p className="mt-1.5 text-ink-muted">Emergency cards you manage for yourself and your family.</p>
        </div>
        <Button asChild>
          <Link href="/profiles/new">
            <Plus aria-hidden="true" className="size-4" />
            Add person
          </Link>
        </Button>
      </div>

      {profiles.length === 0 ? (
        <EmptyPeople />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {profiles.map((profile) => {
            const href =
              profile.action === "card"
                ? `/profiles/${profile.id}/card`
                : profile.action === "review"
                  ? `/profiles/${profile.id}/review`
                  : `/profiles/${profile.id}/upload`;
            const action =
              profile.action === "card"
                ? "View card →"
                : profile.action === "review"
                  ? "Continue review →"
                  : "Upload documents →";
            const relation = relationLabel(profile.relation);
            const subtitle = profile.age ? `${relation} · ${profile.age}` : relation;
            return (
              <Link
                key={profile.id}
                href={href}
                className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 text-ink"
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={cn(
                      "inline-flex size-12 items-center justify-center rounded-full font-semibold",
                      profile.action === "card" ? "bg-primary-soft text-primary" : "bg-surface-muted text-ink-muted",
                    )}
                  >
                    {initials(profile.fullName)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold">{profile.fullName}</span>
                    <span className="block text-sm text-ink-muted">{subtitle}</span>
                  </span>
                  <Status status={profile.status} count={profile.needsReviewCount} />
                </div>
                {profile.emptyDetail ? (
                  <p className="text-[13px] text-ink-muted">{profile.emptyDetail}</p>
                ) : (
                  <p className="flex gap-6 text-[13px] text-ink-muted">
                    <span>
                      <b className="font-mono text-ink">{profile.documentCount}</b> documents
                    </span>
                    <span>
                      <b className="font-mono text-ink">{profile.factCount}</b> facts
                    </span>
                    {profile.alertCount > 0 ? (
                      <span>
                        <b className="font-mono text-warning">{profile.alertCount}</b> alert
                      </span>
                    ) : (
                      <span>
                        <b className="font-mono text-ink">{profile.viewCount}</b> views
                      </span>
                    )}
                  </p>
                )}
                <span className="flex items-center justify-between border-t border-surface-muted pt-4 text-[13px]">
                  <span className="text-ink-muted">{profile.updatedLabel}</span>
                  <span className="font-semibold text-primary">{action}</span>
                </span>
              </Link>
            );
          })}
          <Link
            href="/profiles/new"
            className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-line p-6 text-center text-ink-muted"
          >
            <FolderIcon />
            <span className="font-semibold text-ink">Add someone</span>
            <span className="text-sm">Start with the folder you already have.</span>
          </Link>
        </div>
      )}
    </main>
  );
}

function Status({ status, count }: { status: string; count: number }) {
  if (status === "live") {
    return (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-verified-soft px-2.5 text-xs font-semibold text-verified">
        <span className="size-1.5 rounded-full bg-verified" aria-hidden="true" />
        Live
      </span>
    );
  }
  if (status === "needs_review") {
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-warning-soft px-2.5 text-xs font-semibold text-warning">
        Needs review · {count}
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-surface-muted px-2.5 text-xs font-semibold text-ink-muted">
      Draft
    </span>
  );
}

function EmptyPeople() {
  return (
    <div className="rounded-lg border border-dashed border-line bg-surface px-6 py-16 text-center">
      <h2 className="font-display text-4xl font-normal">Start with the folder you already have.</h2>
      <p className="mx-auto mt-3 max-w-md text-ink-muted">
        The sample profiles were removed from this preview.
      </p>
      <form
        action={async () => {
          "use server";
          await restoreSampleProfiles();
          revalidatePath("/dashboard");
        }}
        className="mt-6"
      >
        <Button type="submit" variant="secondary">
          Restore sample profiles
        </Button>
      </form>
    </div>
  );
}

function FolderIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="text-primary">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M12 11v5M9.5 13.5h5" />
    </svg>
  );
}
