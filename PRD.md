# MediBridge — Product Requirements Document

> **One-liner:** Turn a messy pile of medical papers into a verified, one-page emergency health card that any doctor can scan in seconds.
>
> **Hackathon brief:** Build a Gemini-powered app for societal benefit that acts as a universal bridge between human intent and complex systems — taking unstructured, messy, real-world inputs and converting them into structured, verified, life-saving actions.

| | |
|---|---|
| **Status** | Draft v1 — hackathon build |
| **Owner** | S. Jayish |
| **Stack** | Next.js (App Router, npm) · Neon Postgres · Auth.js · Gemini API · Vercel |
| **Companion docs** | `architecture.md` · `design.md` · `CLAUDE.md` |

---

## 1. Problem

In India (and most places), a patient's medical history lives in a plastic folder: handwritten prescriptions, lab printouts, discharge summaries, scan reports — in English, Hindi and regional languages, from a dozen different hospitals and clinics.

When an emergency happens:
- The ER doctor has **minutes**, not time to read a folder (if it's even there).
- **Allergies, blood thinners, implants and chronic conditions get missed**, which leads to dangerous drug reactions, wrong anaesthesia and delayed treatment.
- Families, especially children of elderly parents, **can't answer basic questions** ("Is he on any blood thinners?") under stress.
- Duplicate or interacting medicines from different doctors go unnoticed for years.

**The gap:** the information already exists, but it isn't structured, verified or reachable when it matters.

## 2. Solution

MediBridge lets a person (or their family member) **photograph or upload everything they have**, optionally add a voice note, and Gemini converts it into:

1. A **structured health profile**: conditions, current medicines, allergies, blood group, implants, procedures, recent vitals/labs, doctors.
2. A **verification layer**: every fact is linked to the exact source document and region it came from, with a confidence score. Low-confidence facts must be confirmed by a human. Medicines are checked for **interactions and duplicates**.
3. An **action layer**: a one-page **Emergency Card** with a **QR code** that opens an "ER Mode" view, which needs no login and puts critical facts first. It can be shared with emergency contacts and saved as a lock-screen image.

## 3. Goals & non-goals

### Goals (hackathon scope)
- G1: Upload 1–20 messy documents (images/PDF) plus an optional voice note, and get a structured profile in **under 30 s**.
- G2: Every extracted fact is **traceable to its source** (document + snippet) with a confidence score.
- G3: Human-in-the-loop **review & confirm** step before a card goes live.
- G4: Flag **drug–drug interactions, duplicate medicines and allergy conflicts**.
- G5: Generate a shareable **Emergency Card plus QR code → public ER Mode page**.
- G6: Secure auth; medical data visible only to the owner, except through the explicit, revocable QR link.
- G7: Deployed on Vercel with a polished, demo-ready UI.

### Non-goals
- Not a diagnosis or treatment tool. MediBridge **never recommends** treatment.
- No integration with hospital EMR/ABDM systems in v1 (listed as future work).
- No native mobile app (the web app is responsive and installable as a PWA).
- No multi-tenant clinic/hospital accounts in v1.

## 4. Users & personas

| Persona | Description | Key need |
|---|---|---|
| **Caregiver (primary)**: *Ananya, 29* | Works in Bengaluru; parents live in Kerala. Dad has diabetes and a heart stent and sees 3 doctors. | "If something happens to Dad, I need doctors to know everything instantly." |
| **Patient**: *Rajesh, 62* | Has a folder of papers and isn't tech-savvy. | "Just tell me what to carry." |
| **ER doctor**: *Dr. Meera* | Sees 80+ patients per shift. | "Allergies, blood thinners, implants, in 5 seconds." |
| **Emergency contact / bystander** | Finds the patient unconscious. | Scan QR → know who to call and what's critical. |

## 5. Core user flows

### Flow A — Create a card (caregiver)
1. Sign up / sign in (Google or email magic link).
2. **Create profile** for self or a family member (name, DOB, relation).
3. **Upload**: drag-drop or camera capture of documents; optional voice note ("Papa had angioplasty in 2021 at Amrita, he's allergic to sulfa").
4. **Processing screen**: live progress per document (reading → extracting → cross-checking).
5. **Review screen** (the verification moment):
   - The left side shows the structured facts grouped by category.
   - Click any fact to see the **source crop/snippet** on the right.
   - Each fact has a confidence chip: High / Medium / **Needs review**.
   - **Conflicts** are shown explicitly (e.g. "Blood group: B+ in report A, O+ in report B, please confirm").
   - **Safety alerts** banner: interactions, duplicates, allergy conflicts.
   - The user confirms, edits or rejects each flagged fact.
6. **Publish card**: generates the Emergency Card plus QR code.
7. **Share**: download PDF, download lock-screen image, copy link, send to emergency contacts.

### Flow B — ER Mode (doctor / bystander)
1. Scan QR → `/e/{token}` (public, no login, `noindex`).
2. **Critical strip** (red): allergies, anticoagulants/antiplatelets, implants/devices, blood group.
3. Then: active conditions → current medications (generic + brand) → recent key labs → emergency contacts (tap-to-call) → last updated date and "verified by family on {date}".
4. Access is logged, and the owner sees "Card viewed at 14:32".

### Flow C — Update
- Add new documents at any time. Gemini merges them into the existing profile, marks superseded facts (e.g. an old dose) and asks for re-confirmation of anything that changed.

## 6. Functional requirements

### 6.1 Auth & accounts
- FR-1: Sign in with **Google OAuth** and **email magic link** (Auth.js).
- FR-2: A user can manage **multiple patient profiles** (self + family).
- FR-3: All dashboard routes are protected; all data queries are scoped by `userId`.
- FR-4: Account deletion permanently removes all profiles, documents and blobs.

### 6.2 Ingestion
- FR-5: Accept JPG/PNG/HEIC/WebP/PDF, max 10 MB each, max 20 per batch.
- FR-6: Mobile camera capture via `<input capture>`.
- FR-7: Voice note recording in the browser (max 2 min), transcribed by Gemini.
- FR-8: Files are stored privately (see architecture); originals are never public.

### 6.3 Extraction (Gemini)
- FR-9: Per document, Gemini returns **schema-validated JSON** (Zod) with: document type, date, facility, doctor, and a list of facts.
- FR-10: Each fact includes `category`, `value`, `normalized` (e.g. generic drug name), `sourceQuote` (verbatim text as read), `bbox` (normalized box on the page, for images) and `confidence` (0–1).
- FR-11: Handles handwriting, mixed English/Hindi/regional scripts, Indian brand names (e.g. *Ecosprin 75* → aspirin 75 mg) and abbreviations (BD, TDS, SOS, HS).
- FR-12: Voice-note facts are tagged with source `voice` and default to "Needs review".

### 6.4 Consolidation & verification
- FR-13: A **merge step** combines facts across documents, de-duplicates them, picks the most recent value and records conflicts.
- FR-14: **Medication safety check**: a deterministic rule table of high-risk interactions (e.g. warfarin + NSAIDs, clopidogrel + omeprazole, metformin + contrast) plus Gemini reasoning, plus allergy-class conflicts (sulfa, penicillin, NSAID). Each alert states its source (rule vs. AI) and severity.
- FR-15: Any fact with confidence < 0.75, any conflict, and all voice-sourced facts are flagged **Needs review**.
- FR-16: The card **cannot be published** while critical-category facts (allergies, anticoagulants, blood group, implants) remain unreviewed.

### 6.5 Emergency Card & sharing
- FR-17: Publishing creates a **share token** (random, 32+ chars) mapped to a snapshot of the confirmed profile.
- FR-18: QR encodes `https://{domain}/e/{token}`.
- FR-19: Export: A6 printable PDF, 1080×2340 lock-screen PNG, wallet-size card.
- FR-20: The owner can **revoke / rotate** the token at any time; old QR codes stop working immediately.
- FR-21: The ER Mode page is server-rendered, loads under 1 s on 3G, and needs no JS for the critical content.
- FR-22: Access log (timestamp, coarse user-agent; no IP stored long-term).

### 6.6 Dashboard
- FR-23: List of profiles with card status (Draft / Needs review / Live) and last-updated date.
- FR-24: Document library per profile with thumbnails and their extracted facts.
- FR-25: Emergency contacts (name, relation, phone).

## 7. Non-functional requirements
- **Privacy:** health data is sensitive. TLS everywhere, private blob storage, signed short-lived URLs, no third-party analytics on ER pages, `robots: noindex` on `/e/*`, minimal logging (no PHI in logs).
- **Safety:** persistent disclaimer: "Information is provided by the patient/family and AI-extracted; verify clinically."
- **Performance:** extraction p50 < 15 s for 5 docs; ER page TTFB < 300 ms.
- **Accessibility:** WCAG 2.1 AA; ER Mode is readable in bright light, with large type.
- **i18n:** UI in English for v1; ER card labels in English plus an optional Hindi line.
- **Reliability:** extraction jobs are idempotent and retryable; a partial failure on one document doesn't block the others.

## 8. Success metrics (demo + pilot)
| Metric | Target |
|---|---|
| Time from upload to reviewed card | < 3 min |
| Field-level extraction accuracy (on test set of 30 real-world docs) | ≥ 90% |
| Critical facts with source trace | 100% |
| ER Mode "time to find allergies" (user test) | < 5 s |
| Interaction alerts caught on seeded test cases | 100% of rule-table cases |

## 9. Demo script (3 minutes)
1. **0:00 Problem (20 s):** Hold up a real messy folder. "This is Rajesh's medical history. An ER doctor has 2 minutes."
2. **0:20 Upload (30 s):** Drop 8 photos (handwritten Rx, lab report, Hindi discharge summary) plus a 10-second voice note.
3. **0:50 Live extraction (20 s):** Progress per document.
4. **1:10 Verify (50 s):** Click "Allergy: Sulfa" → source crop highlights the handwritten line. Show the conflict on blood group, resolve it. Show the **red alert: Clopidogrel + Omeprazole interaction** detected across two different doctors' prescriptions.
5. **2:00 Publish (20 s):** Card plus QR code generated.
6. **2:20 ER Mode (30 s):** Scan QR with a phone on stage → critical strip shows allergies, antiplatelet and stent in under 5 s.
7. **2:50 Close (10 s):** "Messy papers in. Verified, life-saving action out."

## 10. Risks & mitigations
| Risk | Mitigation |
|---|---|
| AI hallucinates a fact | Required `sourceQuote` plus human review for critical categories; facts without a source are dropped |
| Wrong drug interaction advice | Deterministic rule table for high-severity pairs; AI alerts labelled "AI-suggested, verify" |
| Leaked QR = leaked health data | Revocable tokens, minimal snapshot (only what's needed in ER), access log, owner notified on view |
| Gemini latency/timeouts | Parallel per-doc extraction, streaming progress, Flash-class model, retries |
| Poor photo quality | Client-side quality hint (blur/dark detection) and "retake" prompt |

## 11. Future work
- ABDM / ABHA health-record integration.
- Offline-first PWA with the card cached on device.
- Multilingual ER card (auto-translate for travel).
- Medication reminders from the extracted schedule.
- Clinic mode: a doctor uploads on behalf of a patient with consent.

## 12. Milestones (hackathon)
| # | Milestone | Done when |
|---|---|---|
| M1 | Scaffold + auth + DB | Sign in works on Vercel preview; Neon connected; migrations run |
| M2 | Upload + storage | Files upload to private Blob, rows in `documents` |
| M3 | Gemini extraction | Structured facts with sourceQuote + confidence saved per doc |
| M4 | Merge + safety checks | Consolidated profile, conflicts, interaction alerts |
| M5 | Review UI | Source-trace panel, confirm/edit/reject, publish gate |
| M6 | Card + QR + ER Mode | Public ER page, PDF/PNG export, revoke |
| M7 | Polish + demo data | Landing page, seeded demo profile, demo script rehearsed |
