import Link from "next/link";
import { Check } from "lucide-react";
import { Disclaimer } from "@/components/chrome/disclaimer";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="bg-paper text-ink">
      <header className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-6 px-6 py-5">
        <Link href="/" className="font-display text-[28px]">
          MediBridge
        </Link>
        <nav className="flex flex-wrap gap-6 text-[15px] font-medium text-ink-muted">
          <a href="#how">How it works</a>
          <a href="#er">For doctors</a>
          <a href="#privacy">Privacy</a>
        </nav>
        <div className="ml-auto flex gap-2">
          <Button asChild variant="ghost">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/sign-in">Create my card</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-6 pt-16 pb-24">
        <div className="min-w-0 flex-1 basis-[480px]">
          <div className="inline-flex h-7 items-center rounded-full border border-line bg-surface px-3 text-[13px] font-medium text-ink-muted">
            Powered by Gemini · Built for India
          </div>
          <h1 className="mt-5 font-display text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.04] font-normal">
            Your whole medical history. One scan away.
          </h1>
          <p className="mt-6 max-w-[520px] text-[19px] leading-normal text-ink-muted">
            Snap your prescriptions, reports and discharge papers. MediBridge turns them into a verified emergency card any doctor can read in 5 seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/sign-in">Create my card</Link>
            </Button>
            <Button asChild variant="secondary">
              <a href="#how">See how it works</a>
            </Button>
          </div>
        </div>
        <div className="relative min-h-[460px] min-w-0 flex-1 basis-[480px]">
          <div className="absolute top-10 left-0 hidden w-[220px] -rotate-8 rounded-sm border border-line bg-surface p-5 font-hand text-xl leading-normal text-ink sm:block">
            Rx
            <br />
            T. Ecosprin 75 — OD
            <br />
            T. Clopilet 75 — OD
            <br />
            Allergic: Sulfa ✕
          </div>
          <div className="absolute top-[150px] left-[70px] hidden w-[210px] rotate-[5deg] rounded-sm border border-line bg-surface p-4 text-xs leading-loose text-ink-muted sm:block">
            <b className="text-ink">LAB REPORT</b>
            <br />
            HbA1c ........ 7.8 %
            <br />
            Creatinine ... 1.1
            <br />
            Blood group .. B+
          </div>
          <div className="relative w-full max-w-[300px] rounded-xl border border-line bg-surface p-6 shadow-float sm:absolute sm:top-7 sm:right-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xl font-bold">Rajesh Kumar</div>
                <div className="text-sm text-ink-muted">62 · Male</div>
              </div>
              <div className="size-16 rounded-sm border border-line bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_4px,var(--color-surface)_4px_8px)]" aria-hidden="true" />
            </div>
            <div className="mt-4 flex flex-col gap-2 rounded-md bg-critical p-3.5 text-[13px] text-surface">
              <div>
                <div className="text-[11px] tracking-wide opacity-85">ALLERGIES</div>
                <b className="text-base">Sulfa drugs</b>
              </div>
              <div>
                <div className="text-[11px] tracking-wide opacity-85">BLOOD THINNERS</div>
                <b className="text-base">Clopidogrel 75 mg</b>
              </div>
              <div className="flex gap-6">
                <div>
                  <div className="text-[11px] tracking-wide opacity-85">IMPLANT</div>
                  <b>Stent (2021)</b>
                </div>
                <div>
                  <div className="text-[11px] tracking-wide opacity-85">BLOOD</div>
                  <b>B+</b>
                </div>
              </div>
            </div>
            <div className="mt-3.5 flex items-center gap-1.5 text-[13px] font-medium text-verified">
              <Check aria-hidden="true" className="size-4" />
              Verified by family · 01 Dec
            </div>
          </div>
        </div>
      </section>

      <section className="bg-ink text-surface">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-16 md:grid-cols-3">
          <Problem title="Scattered papers." body="Prescriptions from five doctors, in three languages, in one plastic folder." />
          <Problem title="No time to read." body="In an emergency the doctor has minutes, and the folder is usually at home." />
          <Problem title="Missed allergies." body="Allergies, blood thinners and implants are what matter most, and what gets missed." />
        </div>
      </section>

      <section id="how" className="mx-auto max-w-[1200px] px-6 py-24">
        <div className="text-[13px] font-semibold tracking-[0.08em] text-primary">HOW IT WORKS</div>
        <h2 className="mt-3 mb-12 font-display text-5xl font-normal">Three steps. Under three minutes.</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <Step n="01" title="Upload anything" body="Photos, PDFs, handwritten notes, Hindi discharge papers, plus a voice note for what the papers don't say." />
          <Step n="02" title="Verify every fact" body="Gemini extracts each medicine, allergy and condition and shows exactly where it read it. You confirm what matters." />
          <Step n="03" title="Share one QR" body="A printable card and lock-screen image. Any doctor scans it and sees what's critical first." />
        </div>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-6 pb-24">
        <div className="min-w-0 flex-1 basis-[400px]">
          <div className="text-[13px] font-semibold tracking-[0.08em] text-primary">VERIFIED, NOT GUESSED</div>
          <h2 className="mt-3 mb-4 font-display text-5xl font-normal">Every fact has a receipt.</h2>
          <p className="text-[17px] leading-relaxed text-ink-muted">
            Tap any medicine or allergy to see the exact line it came from. Low-confidence reads, conflicts between papers and risky drug combinations are flagged for you to check.
          </p>
        </div>
        <div className="flex min-w-0 flex-1 basis-[520px] flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface p-4">
            <span className="w-1 self-stretch rounded-sm bg-critical" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="text-xs text-ink-muted">ALLERGY</div>
              <div className="font-semibold">Sulfa drugs</div>
            </div>
            <span className="inline-flex h-6 items-center rounded-full bg-verified-soft px-2.5 text-xs font-semibold text-verified">High · 96%</span>
            <span className="text-[13px] text-primary">Rx · Dr. Nair · 12 Mar</span>
          </div>
          <div className="rounded-md border border-line bg-surface p-5 font-hand text-2xl leading-relaxed text-ink">
            T. Metformin 500 — BD
            <br />
            <span className="rounded-sm bg-highlight px-1 outline outline-2 outline-warning">Allergic: Sulfa ✕</span>
            <br />
            Review after 1 month
          </div>
          <p className="font-mono text-[13px] text-ink-muted">sourceQuote: &quot;Allergic: Sulfa ✕&quot;</p>
        </div>
      </section>

      <section id="er" className="bg-surface-muted">
        <div className="mx-auto flex max-w-[1200px] flex-wrap-reverse items-center gap-12 px-6 py-24">
          <div className="mx-auto w-[300px] rounded-[40px] border-[10px] border-ink bg-surface px-4 py-5">
            <div className="text-[11px] tracking-wide text-ink-muted">MEDIBRIDGE EMERGENCY INFO</div>
            <div className="mt-1.5 text-[22px] font-bold">Rajesh Kumar</div>
            <div className="text-[13px] text-ink-muted">62 · Male · B+</div>
            <div className="mt-3 rounded-md bg-critical p-3 text-[13px] leading-relaxed text-surface">
              <b>ALLERGY</b> Sulfa drugs
              <br />
              <b>THINNER</b> Clopidogrel
              <br />
              <b>IMPLANT</b> Coronary stent
            </div>
            <div className="mt-3 text-[13px] leading-relaxed">
              <b>Conditions</b>
              <br />
              Type 2 diabetes · CAD
            </div>
            <div className="mt-3 flex h-11 items-center justify-center rounded-md bg-primary text-sm font-semibold text-surface">
              Call Ananya (daughter)
            </div>
          </div>
          <div className="min-w-0 flex-1 basis-[420px]">
            <div className="text-[13px] font-semibold tracking-[0.08em] text-primary">FOR DOCTORS</div>
            <h2 className="mt-3 mb-4 font-display text-5xl font-normal">The 5-second ER view.</h2>
            <p className="mb-5 text-[17px] leading-relaxed text-ink-muted">
              No app, no login. Scan the QR and the critical strip comes first: allergies, blood thinners, implants, blood group. Then conditions, medicines and recent labs.
            </p>
            <Button asChild variant="secondary">
              <Link href="/e/k9Qm3pL8nR2vT7wY4xZ1aB6cD0eF">Preview ER Mode</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] gap-12 px-6 py-24 md:grid-cols-2">
        <div>
          <h2 className="mb-4 font-display text-[40px] font-normal">Built for India.</h2>
          <p className="leading-relaxed text-ink-muted">
            Reads doctors&apos; handwriting, Hindi and regional scripts, and Indian brand names. Ecosprin becomes aspirin, Clopilet becomes clopidogrel, and BD becomes twice a day.
          </p>
        </div>
        <div id="privacy">
          <h2 className="mb-4 font-display text-[40px] font-normal">Your link, your rules.</h2>
          <p className="leading-relaxed text-ink-muted">
            Your documents stay private. The card shows only what an ER needs. Revoke the QR any time and see every time it&apos;s opened.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-6 pb-24">
        <div className="rounded-xl bg-primary px-8 py-16 text-center text-surface">
          <h2 className="font-display text-[clamp(2rem,5vw,3.25rem)] font-normal">Start with the folder you already have.</h2>
          <div className="mt-7">
            <Button asChild className="bg-surface text-ink hover:bg-paper">
              <Link href="/sign-in">Create my card — free</Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-8">
          <span className="font-display text-2xl">MediBridge</span>
          <Disclaimer context="marketing" />
        </div>
      </footer>
    </div>
  );
}

function Problem({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h2 className="font-display text-[32px] font-normal">{title}</h2>
      <p className="mt-2 leading-normal text-surface/75">{body}</p>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-7">
      <div className="font-mono text-primary">{n}</div>
      <h3 className="mt-3 mb-2 text-xl font-semibold">{title}</h3>
      <p className="leading-normal text-ink-muted">{body}</p>
    </div>
  );
}
