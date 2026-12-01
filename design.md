# MediBridge — Design System & Screens

Companion to `PRD.md` and `architecture.md`. Defines the look, feel, tokens, components and every screen.

**Canva reference (landing page direction):** https://canva.link/zjt384sz7tyqp4g
Use it for mood, layout rhythm and section order. The tokens below are the source of truth.

---

## 1. Design principles

1. **Calm under pressure.** The users are often stressed caregivers or busy doctors. Use generous whitespace, one primary action per screen and no visual noise.
2. **Red means danger. Only.** Critical red is reserved for allergies, blood thinners, implants and high-severity alerts. Never use it for buttons, branding or decoration.
3. **Show the receipts.** Every AI-extracted fact can reveal its source. Verification is a visible, satisfying moment, not hidden metadata.
4. **Clinical but warm.** Warm paper background, an editorial serif for headlines, a precise sans for data. It should feel like a well-made medical record, not a SaaS dashboard.
5. **5-second ER test.** Anyone looking at ER Mode must find allergies, blood thinners and blood group within 5 seconds, in bright sunlight, on a cracked phone.

---

## 2. Color tokens

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#F7F5F0` | App/page background (warm off-white) |
| `--surface` | `#FFFFFF` | Cards, panels |
| `--surface-muted` | `#EFECE5` | Secondary panels, upload dropzone |
| `--ink` | `#0F1B2D` | Primary text, dark sections |
| `--ink-muted` | `#5B6575` | Secondary text |
| `--line` | `#E2DED5` | Borders, dividers |
| `--primary` | `#0E7C7B` | Brand teal: primary buttons, links, focus |
| `--primary-hover` | `#0A6463` | |
| `--primary-soft` | `#E3F2F1` | Selected states, info backgrounds |
| `--critical` | `#D93025` | **Danger only**: allergy, anticoagulant, high-severity alert |
| `--critical-soft` | `#FCE8E6` | Critical backgrounds |
| `--warning` | `#B26A00` (text) / `#FFF4D6` (bg) | Needs review, medium alerts |
| `--verified` | `#1E7D3A` (text) / `#E6F4EA` (bg) | Confirmed facts |
| `--highlight` | `rgba(255, 214, 10, 0.35)` | Source-snippet highlight box on documents |

Dark mode is **not** required for v1, **except** ER Mode supports a high-contrast toggle (ink background, white text, critical red stays).

Contrast: all text/background pairs above meet WCAG AA. Check any new pair before use.

---

## 3. Typography

| Role | Font | Size / line-height / weight |
|---|---|---|
| Display (landing hero) | **Instrument Serif** | 56–72 / 1.05 / 400 |
| H1 | Instrument Serif | 40 / 1.1 / 400 |
| H2 | Geist Sans | 24 / 1.25 / 600 |
| H3 | Geist Sans | 18 / 1.35 / 600 |
| Body | Geist Sans | 16 / 1.55 / 400 |
| Small / label | Geist Sans | 13 / 1.4 / 500, letter-spacing 0.01em |
| Data / doses / IDs | **Geist Mono** | 14 / 1.4 / 500 |
| ER critical values | Geist Sans | 28 / 1.15 / 700 |

Load with `next/font` (`geist` package + `next/font/google` for Instrument Serif). Use serif only for headlines on marketing pages and the card title, never inside data tables.

---

## 4. Spacing, radius, elevation

- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Container: max-width 1200 px marketing, 1080 px app; side padding 24 px (mobile 16 px).
- Radius: `sm` 8 px (inputs, chips), `md` 12 px (buttons), `lg` 20 px (cards), `xl` 28 px (hero panels, emergency card).
- Elevation: prefer borders (`--line`) over shadows. One shadow token for floating elements: `0 8px 24px rgba(15, 27, 45, 0.08)`.
- Motion: 150–200 ms ease-out for hovers; 300 ms for panel slides. Respect `prefers-reduced-motion`.

---

## 5. Core components

| Component | Notes |
|---|---|
| **Button** | `primary` (teal filled), `secondary` (ink outline), `ghost`. Height 44 px min (touch). Never red. Destructive actions use an ink outline plus a confirm dialog that names the consequence. |
| **ConfidenceChip** | `High` (verified green), `Medium` (neutral), `Needs review` (warning amber with dot). Shows % on hover. |
| **SourceBadge** | Small icon + "Rx · Dr. Nair · 12 Mar 2025" or "Voice note". Click → opens the source panel. |
| **FactRow** | Category icon · value (mono for dose) · ConfidenceChip · SourceBadge · actions (✓ Confirm / ✎ Edit / ✕ Reject). Critical facts have a 4 px left border in `--critical`. |
| **AlertBanner** | Severity colour, title, plain-language detail, involved facts as chips, origin tag ("Rule-based" / "AI-suggested, verify"). |
| **ConflictCard** | Shows two+ values side by side with their sources; radio to choose one, or "Enter manually". |
| **DocumentThumb** | Thumbnail, doc type label, status ring (uploaded/extracting/done/failed). |
| **SourceViewer** | Zoomable document image with a `--highlight` box drawn from the normalized bbox; for PDFs, the page plus highlighted quote text below. |
| **CriticalStrip** | ER Mode top block: red background, white text, large values. Allergies, blood thinners, implants, blood group. |
| **EmergencyCard** | The shareable artifact (see §7). |
| **ProgressStepper** | Upload → Read → Verify → Share (shown on app flow pages). |

Icons: **Lucide**. Use a pill icon for medications, a triangle-alert for allergies, a droplet for blood group, a cpu or heart-pulse for implants, a stethoscope for conditions and a flask for labs.

---

## 6. Screens

### 6.1 Landing page `/`
Follows the Canva reference.
1. **Nav**: logo wordmark "MediBridge" (serif), links (How it works, For doctors, Privacy), "Sign in" ghost and "Create my card" primary.
2. **Hero**: headline *"Your whole medical history. One scan away."* Subhead: *"Snap your prescriptions, reports and discharge papers. MediBridge turns them into a verified emergency card any doctor can read in 5 seconds."* CTAs: *Create my card* / *See how it works*. Visual: a stack of tilted, messy paper documents on the left morphing into a clean Emergency Card with a QR code on the right (illustration or animated SVG; no stock doctor photos).
3. **Problem strip** (ink background): 3 short stats/statements about missed allergies and scattered records. Use only sourced numbers, or plain statements if unsourced.
4. **How it works**: 3 steps with small UI vignettes: *Upload anything* → *Verify every fact* → *Share one QR*.
5. **"Every fact has a receipt"**: a split showing a FactRow on the left and a handwritten prescription crop with the highlight box on the right.
6. **ER Mode preview**: a phone mockup with the CriticalStrip.
7. **Built for India**: handwriting, Hindi/regional scripts, Indian brand names → generics.
8. **Privacy**: you control the link, revoke any time, see who viewed it.
9. **Final CTA + footer**: disclaimer *"MediBridge organises information. It does not give medical advice."*

### 6.2 Sign in `/sign-in`
Centered card on paper: logo, "Continue with Google", divider, email field plus "Email me a link". Small privacy line below.

### 6.3 Dashboard `/dashboard`
- Header: "Your people" (H1 serif) plus "Add person" button.
- Grid of profile cards: avatar initials, name, relation, age, **status pill** (Draft / Processing / Needs review · 3 / Live), last updated and a quick action ("Continue review", "View card").
- Empty state: an illustration of a paper folder with *"Start with the folder you already have."*

### 6.4 New profile `/profiles/new`
A short form: full name, date of birth, sex, relation (chips: Me, Father, Mother, Spouse, Child, Other). Then go to upload.

### 6.5 Upload `/profiles/[id]/upload`
- Big dropzone (`--surface-muted`, dashed `--line` border, radius xl): *"Drop prescriptions, lab reports, discharge summaries, scans."* Buttons: *Take photo* (mobile camera) · *Choose files*.
- Thumbnail grid of added files with remove ×; a client-side blur/dark warning chip ("Looks blurry, retake?").
- **Voice note card**: mic button, waveform, 2-minute limit, hint text *"Tell us anything the papers don't say — e.g. 'Allergic to sulfa, had a stent in 2021.'"*
- Sticky footer: "8 files · 1 voice note", primary *"Read my documents"*.

### 6.6 Processing `/profiles/[id]/processing`
- A list of DocumentThumbs with live status rings and per-doc microcopy: *Reading handwriting… / Found 6 facts / Couldn't read this page, retake?*
- A final step: *Cross-checking medicines across doctors…*
- Auto-advances to Review. This screen should feel alive (subtle shimmer on active items) but never fake.

### 6.7 Review `/profiles/[id]/review` (**the hero screen**)
Desktop: two columns (60/40). Mobile: a single column with SourceViewer as a bottom sheet.

**Left column**
- **Summary bar**: "42 facts · 5 need your review · 2 safety alerts", with a progress ring.
- **AlertBanners** (high severity first), e.g. *"Clopidogrel + Omeprazole: omeprazole can reduce clopidogrel's effect. Prescribed by different doctors. Rule-based."*
- **ConflictCards**, e.g. blood group B+ vs O+.
- **Fact sections** (collapsible): Critical (allergies, blood thinners, implants, blood group) → Medications → Conditions → Procedures → Labs & vitals → Doctors & facilities.
- A filter toggle: "Show only needs review".

**Right column — SourceViewer**
- Selecting a fact scrolls/zooms to the document and draws the highlight box. The verbatim `sourceQuote` appears below in mono with the extracted value next to it.

**Footer CTA**: *"Publish emergency card"*. Disabled with a tooltip until all critical facts are reviewed ("2 critical facts still need your review").

### 6.8 Card `/profiles/[id]/card`
- Large EmergencyCard preview, the QR code and a "Live" pill.
- Actions: Download PDF · Save lock-screen image · Copy link · Share to contacts · **Revoke & regenerate** (confirm dialog).
- "Recent views" list (time + device type).
- Emergency contacts editor.

### 6.9 ER Mode `/e/[token]` (public)
Mobile-first, works without JS, prints well.
1. Top bar: small "MediBridge Emergency Info", patient name (28 px bold), age · sex.
2. **CriticalStrip** (red): `ALLERGIES` Sulfa drugs, Penicillin · `BLOOD THINNERS` Clopidogrel 75 mg OD · `IMPLANTS` Coronary stent (2021) · `BLOOD GROUP` B+
3. **Conditions** as a simple list.
4. **Current medications** table: generic (bold) · brand (muted) · dose · frequency (mono).
5. **Recent labs** (max 5) with dates.
6. **Emergency contacts**: large tap-to-call buttons.
7. Footer: *"Verified by family on 01 Dec 2026 · Information provided by patient/family; verify clinically."*
- A high-contrast toggle in the corner. No nav, no marketing, no tracking.

---

## 7. Emergency Card (exportable artifact)

- **A6 PDF / wallet card (85.6 × 54 mm front + back)** and **lock-screen PNG 1080×2340**.
- Layout: name + age/sex at top-left, QR top-right (min 28 mm on print); red CriticalStrip in the middle; 1–2 emergency contacts at the bottom; tiny footer "Scan for full emergency info".
- Lock-screen version: keep the top 30% clear for the phone clock; content sits in the lower 65%.

---

## 8. Voice & microcopy

- Plain, short, reassuring. Say "medicines", not "pharmacological agents".
- Never claim certainty: say *"We read"* and *"We found"*, not *"Your diagnosis is"*.
- Review prompts: *"Is this right?"* · *"We weren't sure about this one."* · *"These two papers disagree. Which is current?"*
- Errors: *"We couldn't read page 2 of this report. Try a brighter photo."*
- Safety alert tone: factual plus next step, e.g. *"Ask the prescribing doctor whether both are still needed."*

---

## 9. Responsive & accessibility

- Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Touch targets ≥ 44 px; visible focus ring (2 px `--primary`, 2 px offset).
- Don't rely on colour alone: critical items also carry an icon plus an uppercase label; confidence chips carry text.
- All images of documents need alt text ("Prescription from Dr. Nair, 12 Mar 2025").
- ER Mode: minimum body size 18 px, critical values 28 px, passes AA in high-contrast mode too.

---

## 10. Tailwind v4 theme snippet

```css
/* app/globals.css */
@import "tailwindcss";

@theme {
  --color-paper: #F7F5F0;
  --color-surface: #FFFFFF;
  --color-surface-muted: #EFECE5;
  --color-ink: #0F1B2D;
  --color-ink-muted: #5B6575;
  --color-line: #E2DED5;
  --color-primary: #0E7C7B;
  --color-primary-hover: #0A6463;
  --color-primary-soft: #E3F2F1;
  --color-critical: #D93025;
  --color-critical-soft: #FCE8E6;
  --color-warning: #B26A00;
  --color-warning-soft: #FFF4D6;
  --color-verified: #1E7D3A;
  --color-verified-soft: #E6F4EA;

  --font-display: "Instrument Serif", ui-serif, Georgia, serif;
  --font-sans: "Geist", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, monospace;

  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-xl: 28px;
}
```
