"use client";

import { useState } from "react";
import type { CardSnapshot } from "@/lib/contracts/domain";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ErView({ snapshot }: { snapshot: CardSnapshot }) {
  const [contrast, setContrast] = useState(false);
  const thinner = snapshot.criticalMeds[0];

  return (
    <div data-contrast={contrast ? "high" : "light"} className="er-page min-h-full bg-paper text-ink">
      <div className="mx-auto flex min-h-full w-full max-w-[480px] flex-col gap-5 px-4 py-5 text-er">
        <div className="flex items-center justify-between gap-3">
          <span className="er-muted text-xs font-semibold tracking-[0.08em] text-ink-muted">MEDIBRIDGE EMERGENCY INFO</span>
          <button
            type="button"
            aria-pressed={contrast}
            aria-label="High contrast"
            onClick={() => setContrast((value) => !value)}
            className="er-line inline-flex h-11 items-center rounded-full border border-line px-3 text-[13px] font-semibold"
          >
            ◐ Contrast
          </button>
        </div>
        <div>
          <h1 className="text-[30px] leading-[1.15] font-bold">{snapshot.name}</h1>
          <p className="er-muted mt-0.5 text-er text-ink-muted">
            {snapshot.age} years · {snapshot.sex}
          </p>
        </div>
        <section aria-label="Critical information" className="flex flex-col gap-3.5 rounded-lg bg-critical p-5 text-surface">
          <div>
            <div className="text-xs font-semibold tracking-[0.1em] opacity-90">⚠ ALLERGIES</div>
            <div className="text-critical-value font-bold">{snapshot.allergies.join(", ") || "None listed"}</div>
          </div>
          <div className="h-px bg-surface/30" />
          <div>
            <div className="text-xs font-semibold tracking-[0.1em] opacity-90">BLOOD THINNERS</div>
            <div className="text-critical-value font-bold">
              {thinner ? `${thinner.generic} ${thinner.dose ?? ""}`.trim() : "None listed"}
            </div>
            {thinner?.note ? <div className="text-base opacity-90">+ {thinner.note}</div> : null}
          </div>
          <div className="h-px bg-surface/30" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-semibold tracking-[0.1em] opacity-90">IMPLANT</div>
              <div className="text-xl leading-tight font-bold">{snapshot.implants[0] ?? "None listed"}</div>
            </div>
            <div>
              <div className="text-xs font-semibold tracking-[0.1em] opacity-90">BLOOD GROUP</div>
              <div className="text-critical-value font-bold">{snapshot.bloodGroup ?? "Unknown"}</div>
            </div>
          </div>
        </section>
        <section>
          <h2 className="er-muted mb-2 text-sm tracking-[0.08em] text-ink-muted">CONDITIONS</h2>
          <div className="er-card er-line rounded-lg border border-line bg-surface px-4">
            {snapshot.conditions.map((condition, index) => (
              <div
                key={condition}
                className={cn("py-3 font-semibold", index < snapshot.conditions.length - 1 && "er-line border-b border-line")}
              >
                {condition}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="er-muted mb-2 text-sm tracking-[0.08em] text-ink-muted">CURRENT MEDICINES</h2>
          <div className="er-card er-line rounded-lg border border-line bg-surface px-4">
            {snapshot.medications.map((medicine, index) => (
              <div
                key={medicine.generic}
                className={cn("flex justify-between gap-3 py-3", index < snapshot.medications.length - 1 && "er-line border-b border-line")}
              >
                <div>
                  <div className="font-bold">{medicine.generic}</div>
                  {medicine.brand ? <div className="er-muted text-sm text-ink-muted">{medicine.brand}</div> : null}
                </div>
                <div className="text-right font-mono text-sm whitespace-pre-line">
                  {medicine.dose}
                  {medicine.frequency ? `\n${medicine.frequency}` : ""}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="er-muted mb-2 text-sm tracking-[0.08em] text-ink-muted">RECENT LABS</h2>
          <div className="er-card er-line rounded-lg border border-line bg-surface px-4 text-base">
            {snapshot.labs.map((lab, index) => (
              <div key={lab.name} className={cn("flex justify-between py-2.5", index < snapshot.labs.length - 1 && "er-line border-b border-line")}>
                <span>{lab.name}</span>
                <span className="font-mono">
                  {lab.value} · {shortMonth(lab.date)}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="er-muted mb-2 text-sm tracking-[0.08em] text-ink-muted">EMERGENCY CONTACTS</h2>
          <div className="flex flex-col gap-2.5">
            {snapshot.contacts.map((contact, index) => (
              <a
                key={contact.phone}
                href={`tel:${contact.phone}`}
                className={cn(
                  "inline-flex h-14 items-center justify-center rounded-[14px] text-lg font-bold",
                  index === 0 ? "bg-primary text-surface" : "er-line border border-line font-semibold",
                )}
              >
                Call {contact.name.split(" ")[0]} · {contact.relation}
              </a>
            ))}
          </div>
        </section>
        <footer className="er-muted er-line border-t border-line pt-3.5 text-sm leading-normal text-ink-muted">
          Verified by family on {formatDate(snapshot.verifiedAt)}. Information provided by patient/family and AI-extracted. Verify clinically.
        </footer>
      </div>
    </div>
  );
}

function shortMonth(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit" }).format(date);
}
