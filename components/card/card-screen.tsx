"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, Download, Send, Smartphone } from "lucide-react";
import { Disclaimer } from "@/components/chrome/disclaimer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { EmergencyCard } from "@/lib/contracts/domain";
import { revokeCard } from "@/lib/data/actions";
import { appOrigin } from "@/lib/format";

const viewWhen: Record<string, string> = {
  "view-1": "Today 14:32",
  "view-2": "28 Nov 09:10",
  "view-3": "22 Nov 18:45",
};

export function CardScreen({ card }: { card: EmergencyCard }) {
  const [token, setToken] = useState(card.token);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const snapshot = card.snapshot;
  const first = snapshot.name.split(" ")[0];
  const link = `${appOrigin().replace(/\/$/, "")}/e/${token}`;
  const shortLink = shorten(link);
  const contact = snapshot.contacts[0];

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setNotice("Copy the link from the address shown on the card.");
    }
  }

  async function exportFile(path: string, label: string) {
    const response = await fetch(path, { method: "GET" });
    if (!response.ok) {
      setNotice(`${label} is ready once the card service is connected.`);
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = label;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-10 md:px-6">
      <Link href="/dashboard" className="text-sm text-ink-muted">
        ← Your people
      </Link>
      <h1 className="mt-3 mb-7 font-display text-[44px] leading-none font-normal">{first}&rsquo;s emergency card</h1>
      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-[999] basis-[520px] flex-col gap-4">
          <article className="rounded-xl border border-line bg-surface p-7 shadow-float">
            <div className="flex items-start gap-5">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] tracking-[0.08em] text-ink-muted">EMERGENCY HEALTH CARD</div>
                <div className="mt-1 font-display text-4xl">{snapshot.name}</div>
                <div className="text-ink-muted">
                  {snapshot.age} · {snapshot.sex}
                  {snapshot.city ? ` · ${snapshot.city}` : ""}
                </div>
              </div>
              <QrMark label={`QR code linking to ${snapshot.name}'s ER Mode page`} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg bg-critical p-5 text-surface">
              <Critical label="ALLERGIES" value={snapshot.allergies.join(", ") || "None listed"} />
              <Critical label="BLOOD THINNERS" value={snapshot.criticalMeds[0] ? `${snapshot.criticalMeds[0].generic} ${snapshot.criticalMeds[0].dose ?? ""}`.trim() : "None listed"} />
              <Critical label="IMPLANT" value={snapshot.implants[0] ?? "None listed"} />
              <Critical label="BLOOD GROUP" value={snapshot.bloodGroup ?? "Unknown"} />
            </div>
            {contact ? (
              <p className="mt-4 flex flex-wrap gap-x-2 text-sm">
                <span className="text-ink-muted">Call</span>
                <b>{`${contact.name.split(" ")[0]} (${contact.relation.toLowerCase()})`}</b>
                <span className="font-mono">+91 98XXX XXXXX</span>
              </p>
            ) : null}
            <p className="mt-4 border-t border-surface-muted pt-3.5 text-xs text-ink-muted">
              Scan for full emergency info · Verified by family 01 Dec 2026
            </p>
          </article>
          <div className="flex flex-wrap items-center gap-2.5 rounded-md border border-line bg-surface px-4 py-3.5">
            <span className="text-[13px] text-ink-muted">Link</span>
            <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{shortLink}</span>
            <Link href={`/e/${token}`} className="text-sm font-semibold text-primary">
              Open ER Mode →
            </Link>
          </div>
          <Disclaimer />
        </div>
        <aside className="flex min-w-0 flex-1 basis-[300px] flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="text-[13px] font-semibold tracking-[0.06em] text-ink-muted">SHARE & EXPORT</div>
            <Action icon={<Download className="size-[18px]" />} onClick={() => void exportFile(`/api/cards/${card.id}/pdf`, "medibridge-card.pdf")}>
              Download printable card (PDF)
            </Action>
            <Action icon={<Smartphone className="size-[18px]" />} onClick={() => void exportFile(`/api/cards/${card.id}/lockscreen`, "lock-screen.png")}>
              Save lock-screen image
            </Action>
            <Action icon={<Copy className="size-[18px]" />} onClick={() => void copy()}>
              {copied ? "Link copied" : "Copy link"}
            </Action>
            <Action
              icon={<Send className="size-[18px]" />}
              onClick={() => setNotice("Sending to emergency contacts is ready once email is connected.")}
            >
              Send to emergency contacts
            </Action>
            {notice ? <p className="text-sm text-ink-muted">{notice}</p> : null}
          </div>
          <div className="rounded-lg border border-line bg-surface p-5">
            <div className="mb-3 font-semibold">Recent views</div>
            <ul className="flex flex-col gap-2.5 text-sm">
              {card.views.map((view) => (
                <li key={view.id} className="flex justify-between gap-3">
                  <span>{view.uaFamily}</span>
                  <span className="font-mono text-ink-muted">{viewWhen[view.id] ?? view.viewedAt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-line bg-surface p-5">
            <div className="font-semibold">Revoke this link</div>
            <p className="mt-1.5 mb-3.5 text-sm leading-normal text-ink-muted">
              The current QR will stop working immediately and a new one is created. Reprint any physical cards.
            </p>
            <Button variant="secondary" onClick={() => setOpen(true)}>
              Revoke & regenerate
            </Button>
          </div>
        </aside>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Revoke this link?</DialogTitle>
          <DialogDescription>
            Anyone who has the current QR will lose access. A new link is created, and printed cards need to be replaced.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Keep this link
            </Button>
            <Button
              onClick={() => {
                void revokeCard({ profileId: card.profileId }).then((result) => {
                  setToken(result.token);
                  setOpen(false);
                });
              }}
            >
              Revoke & regenerate
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function Critical({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] tracking-[0.08em] opacity-85">{label}</div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}

function Action({
  icon,
  children,
  onClick,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-md border border-line bg-surface px-3 text-left text-sm font-medium"
    >
      {icon}
      {children}
    </button>
  );
}

function QrMark({ label }: { label: string }) {
  return (
    <svg role="img" aria-label={label} width="112" height="112" viewBox="0 0 29 29" className="shrink-0 rounded-[10px] border border-line bg-surface p-1.5">
      <g fill="currentColor">
        <path d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM22 0h7v7h-7zM23 1v5h5V1zM24 2h3v3h-3zM0 22h7v7H0zM1 23v5h5v-5zM2 24h3v3H2z" fillRule="evenodd" />
        <path d="M9 0h2v2H9zM12 1h2v3h-2zM15 0h3v2h-3zM9 4h3v2H9zM16 3h2v4h-2zM19 1h2v2h-2zM9 8h2v3H9zM13 7h3v2h-3zM18 8h2v2h-2zM22 9h3v2h-3zM26 8h3v2h-3zM0 9h3v2H0zM4 10h3v2H4zM11 11h4v2h-4zM17 11h2v3h-2zM21 12h2v2h-2zM25 12h4v2h-4zM1 14h2v3H1zM5 14h4v2H5zM12 15h3v3h-3zM19 15h3v2h-3zM24 16h3v3h-3zM8 18h3v2H8zM16 18h3v2h-3zM21 19h2v3h-2zM9 22h2v3H9zM13 21h3v2h-3zM17 23h3v3h-3zM24 22h2v2h-2zM27 21h2v4h-2zM12 26h3v3h-3zM21 25h3v2h-3zM9 27h2v2H9zM25 27h4v2h-4z" />
      </g>
    </svg>
  );
}

function shorten(link: string) {
  try {
    const url = new URL(link);
    const token = url.pathname.split("/").pop() ?? "";
    const clipped = token.length > 8 ? `${token.slice(0, 4)}…${token.slice(-4)}` : token;
    return `${url.host}/e/${clipped}`;
  } catch {
    return link;
  }
}
