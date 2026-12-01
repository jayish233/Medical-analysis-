"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Conflict, ReviewFact, ReviewPayload, ReviewState } from "@/lib/contracts/domain";
import { confirmFact, editFact, publishCard, rejectFact, resolveConflict } from "@/lib/data/actions";
import { cn } from "@/lib/utils";

type LocalFact = ReviewFact & { value: string };

export function ReviewScreen({ initial }: { initial: ReviewPayload }) {
  const router = useRouter();
  const [facts, setFacts] = useState<LocalFact[]>(initial.facts);
  const [conflicts, setConflicts] = useState(initial.conflicts);
  const [selectedId, setSelectedId] = useState(initial.facts.find((fact) => fact.isCritical)?.id ?? initial.facts[0]?.id);
  const [manual, setManual] = useState("");
  const [editing, setEditing] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = facts.find((fact) => fact.id === selectedId) ?? facts[0];
  const critical = facts.filter((fact) => fact.isCritical && fact.reviewState !== "rejected");
  const others = facts.filter((fact) => !fact.isCritical && fact.reviewState !== "rejected");
  const openCriticalFacts = critical.filter((fact) => fact.reviewState === "needs_review").length;
  const openConflicts = conflicts.filter((conflict) => conflict.isCritical && !conflict.resolvedValue).length;
  const blocking = openCriticalFacts + openConflicts;
  const needsReview = facts.filter((fact) => fact.reviewState === "needs_review").length + openConflicts;

  const paper = selected?.sources[0]?.paper;

  async function onConfirm(fact: LocalFact) {
    setBusy(true);
    const result = await confirmFact({ profileId: initial.profile.id, factId: fact.id });
    patch(fact.id, { reviewState: result.reviewState });
    setBusy(false);
  }

  async function onEdit(fact: LocalFact) {
    if (!editing.trim()) return;
    setBusy(true);
    const result = await editFact({ profileId: initial.profile.id, factId: fact.id, value: editing });
    patch(fact.id, { reviewState: result.reviewState, value: result.value });
    setEditing("");
    setBusy(false);
  }

  async function onReject(fact: LocalFact) {
    setBusy(true);
    const result = await rejectFact({ profileId: initial.profile.id, factId: fact.id });
    patch(fact.id, { reviewState: result.reviewState });
    setBusy(false);
  }

  function patch(id: string, next: Partial<LocalFact>) {
    setFacts((current) => current.map((fact) => (fact.id === id ? { ...fact, ...next } : fact)));
  }

  async function chooseConflict(conflict: Conflict, factId: string, value: string) {
    setBusy(true);
    await resolveConflict({
      profileId: initial.profile.id,
      conflictId: conflict.id,
      choice: { type: "option", factId },
    });
    setConflicts((current) =>
      current.map((item) => (item.id === conflict.id ? { ...item, resolvedValue: value } : item)),
    );
    setBusy(false);
  }

  async function chooseManual(conflict: Conflict) {
    if (!manual.trim()) return;
    setBusy(true);
    await resolveConflict({
      profileId: initial.profile.id,
      conflictId: conflict.id,
      choice: { type: "manual", value: manual.trim() },
    });
    setConflicts((current) =>
      current.map((item) => (item.id === conflict.id ? { ...item, resolvedValue: manual.trim() } : item)),
    );
    setBusy(false);
  }

  async function publish() {
    setBusy(true);
    await publishCard({ profileId: initial.profile.id });
    router.push(`/profiles/${initial.profile.id}/card`);
  }

  const first = initial.profile.fullName.split(" ")[0];
  const confidence = selected ? Math.round(selected.sources[0] ? confidenceOf(selected) * 100 : 0) : 0;

  const footer = useMemo(() => {
    if (blocking === 0) return "Critical facts are reviewed. You can publish the card.";
    if (blocking === 1) return "1 critical fact still needs your review.";
    return `${blocking} critical facts still need your review.`;
  }, [blocking]);

  return (
    <>
      <main className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-6 px-4 pt-8 pb-28 md:px-6">
        <section className="flex min-w-0 flex-[999] basis-[600px] flex-col gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[40px] leading-none font-normal">Check {first}&rsquo;s facts</h1>
              <p className="mt-1 text-ink-muted">We read 8 documents and 1 voice note. Tap any fact to see where it came from.</p>
            </div>
            <p className="rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm">
              <b className="font-mono">42</b> facts · <b className="font-mono text-warning">{needsReview}</b> need review ·{" "}
              <b className="font-mono text-critical">{initial.alerts.filter((alert) => alert.severity === "high").length}</b> safety alert
            </p>
          </div>

          {initial.alerts
            .filter((alert) => alert.severity === "high")
            .map((alert) => (
              <div key={alert.id} role="alert" className="flex gap-3 rounded-md border border-critical/30 bg-critical-soft p-4">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-critical" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <b>{alert.title}</b>
                    <span className="inline-flex h-[22px] items-center rounded-full bg-critical px-2 text-[11px] font-semibold text-surface">
                      HIGH
                    </span>
                    <span className="inline-flex h-[22px] items-center rounded-full border border-line px-2 text-[11px] font-semibold text-ink-muted">
                      {alert.origin === "rule" ? "Rule-based" : "AI-suggested, verify"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-normal">{alert.detail}</p>
                </div>
              </div>
            ))}

          {conflicts.map((conflict) => (
            <div key={conflict.id} className="rounded-md border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <b>Blood group</b>
                <span className="inline-flex h-[22px] items-center rounded-full bg-warning-soft px-2 text-[11px] font-semibold text-warning">
                  {conflict.resolvedValue ? `Using ${conflict.resolvedValue}` : "These papers disagree"}
                </span>
              </div>
              <p className="mt-1 mb-3 text-sm text-ink-muted">{conflict.prompt}</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {conflict.options.map((option) => {
                  const selectedOption = conflict.resolvedValue === option.value;
                  return (
                    <button
                      key={option.factId}
                      type="button"
                      aria-pressed={selectedOption}
                      onClick={() => void chooseConflict(conflict, option.factId, option.value)}
                      className={cn(
                        "min-h-11 rounded-md border px-3.5 py-3 text-left",
                        selectedOption ? "border-primary bg-primary-soft" : "border-line bg-surface",
                      )}
                    >
                      <div className="text-[22px] font-bold">{option.value}</div>
                      <div className="text-xs text-ink-muted">{option.sourceLabel}</div>
                    </button>
                  );
                })}
              </div>
              <form
                className="mt-3 flex flex-wrap gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void chooseManual(conflict);
                }}
              >
                <Input
                  aria-label="Enter blood group manually"
                  value={manual}
                  onChange={(event) => setManual(event.target.value)}
                  placeholder="Or enter it manually"
                  className="max-w-xs"
                />
                <Button type="submit" variant="secondary">
                  Use this
                </Button>
              </form>
            </div>
          ))}

          <h2 className="mt-2 text-[13px] tracking-[0.08em] text-critical">CRITICAL</h2>
          {critical.map((fact) => (
            <FactRow key={fact.id} fact={fact} selected={fact.id === selected?.id} onPick={() => setSelectedId(fact.id)} onConfirm={() => void onConfirm(fact)} />
          ))}
          <h2 className="mt-2 text-[13px] tracking-[0.08em] text-ink-muted">MEDICINES & CONDITIONS</h2>
          {others.map((fact) => (
            <FactRow key={fact.id} fact={fact} selected={fact.id === selected?.id} critical={false} onPick={() => setSelectedId(fact.id)} onConfirm={() => void onConfirm(fact)} />
          ))}
        </section>

        <aside className="sticky top-6 flex min-w-0 flex-1 basis-[400px] flex-col gap-3.5 rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <b>Source</b>
            <span className="text-xs text-ink-muted">{paper?.meta}</span>
          </div>
          <div className="flex min-h-[260px] flex-col gap-1.5 rounded-md border border-line bg-surface px-5 py-6 font-hand text-[26px] leading-snug text-ink">
            <div className="mb-1.5 border-b border-surface-muted pb-2 font-sans text-[11px] tracking-[0.08em] text-ink-muted">
              {paper?.header}
            </div>
            {paper?.lines.map((line) =>
              line.highlight ? (
                <div key={line.text}>
                  <span className="rounded-sm bg-highlight px-1.5 outline outline-2 outline-warning">{line.text}</span>
                </div>
              ) : (
                <div key={line.text}>{line.text}</div>
              ),
            )}
          </div>
          {selected ? (
            <dl className="grid grid-cols-[110px_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-[13px]">
              <dt className="text-ink-muted">We read</dt>
              <dd className="font-mono">&quot;{selected.sources[0]?.quote}&quot;</dd>
              <dt className="text-ink-muted">Extracted as</dt>
              <dd>
                <b>{selected.value}</b>
              </dd>
              <dt className="text-ink-muted">Confidence</dt>
              <dd className="flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <span className="block h-1.5 bg-verified" style={{ width: `${confidence}%` }} />
                </span>
                <span className="font-mono">{confidence}%</span>
              </dd>
            </dl>
          ) : null}
          {selected && selected.reviewState === "needs_review" ? (
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => void onConfirm(selected)}>
                Confirm
              </Button>
              <form
                className="flex flex-1 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void onEdit(selected);
                }}
              >
                <Input aria-label="Edit fact" value={editing} placeholder="Edit value" onChange={(event) => setEditing(event.target.value)} />
                <Button type="submit" variant="secondary" disabled={busy}>
                  Edit
                </Button>
              </form>
              <Button variant="ghost" disabled={busy} onClick={() => void onReject(selected)}>
                Reject
              </Button>
            </div>
          ) : null}
          <p className="border-t border-surface-muted pt-3 text-xs leading-normal text-ink-muted">
            AI-extracted from your documents. MediBridge organises information. It does not give medical advice.
          </p>
        </aside>
      </main>
      <div className="sticky bottom-0 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 py-3.5 md:px-6">
          <span className="flex-1 text-sm text-ink-muted">{footer}</span>
          {blocking === 0 ? (
            <Button disabled={busy} onClick={() => void publish()}>
              Publish emergency card →
            </Button>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-11 items-center rounded-md bg-line px-5 text-sm font-semibold text-ink-muted"
            >
              Publish emergency card
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function FactRow({
  fact,
  selected,
  critical = true,
  onPick,
  onConfirm,
}: {
  fact: LocalFact;
  selected: boolean;
  critical?: boolean;
  onPick: () => void;
  onConfirm: () => void;
}) {
  const detailText = [fact.normalized?.strength, fact.normalized?.frequency].filter(Boolean).join(" ");
  const detail = detailText && !fact.value.includes(detailText) ? detailText : "";
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-md border px-3.5 py-3",
        selected ? "border-primary bg-primary-soft" : "border-line bg-surface",
      )}
    >
      {critical ? <span className="w-1 self-stretch rounded-sm bg-critical" aria-hidden="true" /> : null}
      <button type="button" onClick={onPick} className="min-h-11 flex-1 text-left">
        <div className="text-xs tracking-wide text-ink-muted">{categoryLabel(fact.category)}</div>
        <div className="text-[15px] font-semibold">
          {fact.value} {detail ? <span className="font-mono text-[13px] font-medium text-ink-muted">{detail}</span> : null}
        </div>
        <div className="mt-0.5 text-xs text-primary">{fact.sources[0]?.label}</div>
      </button>
      <Chip state={fact.reviewState} />
      {fact.reviewState === "needs_review" ? (
        <button
          type="button"
          aria-label="Confirm this fact"
          onClick={onConfirm}
          className="h-9 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-semibold"
        >
          ✓ Confirm
        </button>
      ) : null}
    </div>
  );
}

function Chip({ state }: { state: ReviewState }) {
  if (state === "needs_review") {
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-warning-soft px-2.5 text-xs font-semibold whitespace-nowrap text-warning">
        Needs review
      </span>
    );
  }
  if (state === "confirmed" || state === "edited" || state === "auto_ok") {
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-verified-soft px-2.5 text-xs font-semibold whitespace-nowrap text-verified">
        {state === "auto_ok" ? "High" : state === "edited" ? "Edited" : "Confirmed"}
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-surface-muted px-2.5 text-xs font-semibold text-ink-muted">
      Rejected
    </span>
  );
}

function categoryLabel(category: ReviewFact["category"]) {
  if (category === "allergy") return "ALLERGY";
  if (category === "medication") return "MEDICINE";
  if (category === "implant_device") return "IMPLANT";
  if (category === "condition") return "CONDITION";
  if (category === "procedure") return "PROCEDURE";
  if (category === "lab_result") return "LAB";
  if (category === "vital") return "VITAL";
  if (category === "blood_group") return "BLOOD GROUP";
  return category.replaceAll("_", " ").toUpperCase();
}

function confidenceOf(fact: ReviewFact) {
  if (fact.reviewReason === "voice_source") return 0.6;
  if (fact.reviewReason === "low_confidence") return 0.62;
  if (fact.category === "allergy") return 0.96;
  return 0.9;
}
