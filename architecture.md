# MediBridge — Architecture

Companion to `PRD.md`. This describes **how** the system is built: stack, folder layout, data model, AI pipeline, security and deployment.

---

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router), TypeScript**, package manager **npm** | Server Components, Route Handlers and Server Actions in one deployable |
| Styling | **Tailwind CSS v4** + **shadcn/ui** (Radix) | Fast, accessible primitives; tokens from `design.md` |
| Database | **Neon Postgres** via `@neondatabase/serverless` | Serverless Postgres; branches per Vercel preview |
| ORM / migrations | **Drizzle ORM** + `drizzle-kit` | Type-safe, lightweight, first-class Neon HTTP driver |
| Auth | **Auth.js v5** (`next-auth`) + `@auth/drizzle-adapter` | Google OAuth + email magic link (Resend), DB sessions in Neon |
| AI | **Gemini API** via `@google/genai` | Multimodal (handwriting, PDFs, audio), structured JSON output, bounding boxes |
| File storage | **Vercel Blob** | Native to Vercel; files are never exposed directly (see §7) |
| Validation | **Zod** | Shared schemas for Gemini output, API input and forms |
| QR / exports | `qrcode`, `@react-pdf/renderer`, `next/og` (`ImageResponse`) | QR, A6 PDF card, lock-screen PNG |
| Email | **Resend** | Magic links and "card viewed" notifications |
| Hosting | **Vercel** | Preview deployments, Fluid compute for long AI calls |

### Gemini models
Model IDs live in env vars so they can be swapped without code changes:
- `GEMINI_MODEL_FAST` → per-document extraction (Flash-class, e.g. `gemini-3.8-flash` or alias `gemini-flash-latest`)
- `GEMINI_MODEL_REASON` → consolidation + interaction reasoning (Pro-class, e.g. `gemini-pro-latest`)

> Check the current model list in Google AI Studio at build time and pin a specific version for the demo.

---

## 2. System overview

```
┌──────────────┐   upload (multipart)   ┌──────────────────────┐
│  Browser     │ ─────────────────────▶ │ /api/documents       │──▶ Vercel Blob
│  (Next.js UI)│                        │  (auth, validate)    │──▶ Neon: documents(status=uploaded)
│              │   POST per doc         ├──────────────────────┤
│              │ ─────────────────────▶ │ /api/documents/:id/  │──▶ Gemini FAST (multimodal → JSON)
│              │   (parallel)           │   extract            │──▶ Neon: facts, documents(status=extracted)
│              │   poll status          ├──────────────────────┤
│              │ ◀───────────────────── │ /api/profiles/:id/   │──▶ Rule engine + Gemini REASON
│              │   POST                 │   consolidate        │──▶ Neon: profile_facts, alerts
│              │ ─────────────────────▶ ├──────────────────────┤
│  Review UI   │   Server Actions       │ confirm/edit/publish │──▶ Neon: cards(token, snapshot)
└──────────────┘                        └──────────────────────┘
        ▲
        │ QR scan (public)
┌──────────────┐                        ┌──────────────────────┐
│ Doctor phone │ ─────── GET ─────────▶ │ /e/[token] (RSC,     │──▶ Neon: cards snapshot, card_views
└──────────────┘                        │  no auth, noindex)   │
                                        └──────────────────────┘
```

**Why per-document extraction calls?** Each document gets its own function invocation: they run in parallel, stay within function time limits, fail independently and give natural progress updates.

---

## 3. Folder structure

```
medibridge/
├─ app/
│  ├─ (marketing)/
│  │  └─ page.tsx                     # Landing page
│  ├─ (auth)/
│  │  ├─ sign-in/page.tsx
│  │  └─ verify-request/page.tsx
│  ├─ (app)/                          # Protected — layout checks session
│  │  ├─ layout.tsx
│  │  ├─ dashboard/page.tsx           # Profiles list
│  │  └─ profiles/
│  │     ├─ new/page.tsx
│  │     └─ [profileId]/
│  │        ├─ page.tsx               # Overview / card status
│  │        ├─ upload/page.tsx
│  │        ├─ processing/page.tsx
│  │        ├─ review/page.tsx        # Source-trace verification UI
│  │        ├─ card/page.tsx          # Card preview, QR, exports, revoke
│  │        └─ settings/page.tsx      # Contacts, delete
│  ├─ e/[token]/page.tsx              # PUBLIC ER Mode
│  ├─ api/
│  │  ├─ auth/[...nextauth]/route.ts
│  │  ├─ documents/route.ts           # POST upload
│  │  ├─ documents/[id]/extract/route.ts
│  │  ├─ documents/[id]/file/route.ts # Authenticated file proxy
│  │  ├─ profiles/[id]/consolidate/route.ts
│  │  ├─ profiles/[id]/status/route.ts
│  │  ├─ cards/[id]/pdf/route.ts
│  │  └─ cards/[id]/lockscreen/route.tsx
│  ├─ layout.tsx
│  └─ globals.css
├─ components/
│  ├─ ui/                             # shadcn primitives
│  ├─ upload/  review/  card/  er/  marketing/
├─ lib/
│  ├─ auth.ts                         # Auth.js config
│  ├─ db/
│  │  ├─ index.ts                     # drizzle(neon(...))
│  │  └─ schema.ts
│  ├─ ai/
│  │  ├─ client.ts                    # GoogleGenAI instance
│  │  ├─ schemas.ts                   # Zod: DocumentExtraction, Fact, Consolidation
│  │  ├─ prompts.ts
│  │  ├─ extract.ts
│  │  └─ consolidate.ts
│  ├─ safety/
│  │  ├─ interaction-rules.ts         # Deterministic high-risk pairs
│  │  ├─ allergy-classes.ts
│  │  └─ check.ts
│  ├─ storage.ts                      # Blob put/get helpers
│  ├─ tokens.ts                       # share token gen
│  └─ authz.ts                        # requireUser(), assertOwnsProfile()
├─ drizzle/                           # generated migrations
├─ public/
├─ tests/                             # vitest + fixtures (sample docs)
├─ drizzle.config.ts
├─ middleware.ts                      # protect (app) routes
├─ .env.example
└─ CLAUDE.md  PRD.md  architecture.md  design.md
```

---

## 4. Data model (Drizzle / Postgres)

Auth.js tables (`users`, `accounts`, `sessions`, `verification_tokens`) follow the `@auth/drizzle-adapter` schema.

```ts
// lib/db/schema.ts (sketch)
profiles {
  id            uuid pk default gen_random_uuid()
  userId        text fk → users.id  (on delete cascade)
  fullName      text not null
  dob           date
  sex           text            // 'male' | 'female' | 'other' | null
  relation      text            // 'self' | 'father' | 'mother' | ...
  status        text            // 'draft' | 'processing' | 'needs_review' | 'live'
  createdAt, updatedAt  timestamptz
}

documents {
  id            uuid pk
  profileId     uuid fk → profiles.id (cascade)
  blobPathname  text not null   // never sent to client
  mimeType      text
  kind          text            // 'image' | 'pdf' | 'voice'
  docType       text            // 'prescription' | 'lab_report' | 'discharge_summary' | 'imaging' | 'other'
  docDate       date
  facility      text
  doctor        text
  status        text            // 'uploaded' | 'extracting' | 'extracted' | 'failed'
  error         text
  rawExtraction jsonb           // full validated Gemini output (audit)
  createdAt
}

facts {                          // one row per extracted fact, per source
  id            uuid pk
  documentId    uuid fk → documents.id (cascade)
  profileId     uuid fk → profiles.id (cascade)
  category      text            // see FactCategory enum
  value         text            // as shown to user
  normalized    jsonb           // e.g. {generic:'aspirin', strength:'75 mg', frequency:'OD'}
  sourceQuote   text not null   // verbatim text read from source
  bbox          jsonb           // {page, ymin, xmin, ymax, xmax} 0–1000, nullable
  confidence    real            // 0–1
  createdAt
}

profile_facts {                  // consolidated, user-facing facts
  id            uuid pk
  profileId     uuid fk
  category      text
  value         text
  normalized    jsonb
  isCritical    boolean
  reviewState   text            // 'auto_ok' | 'needs_review' | 'confirmed' | 'edited' | 'rejected'
  reviewReason  text            // 'low_confidence' | 'conflict' | 'voice_source' | 'critical'
  sourceFactIds uuid[]          // → facts.id (traceability)
  supersededBy  uuid            // for updated values
  confirmedAt   timestamptz
}

alerts {
  id            uuid pk
  profileId     uuid fk
  type          text            // 'interaction' | 'duplicate' | 'allergy_conflict' | 'conflict'
  severity      text            // 'high' | 'medium' | 'low'
  origin        text            // 'rule' | 'ai'
  title         text
  detail        text
  factIds       uuid[]
  dismissedAt   timestamptz
}

emergency_contacts { id, profileId, name, relation, phone, sortOrder }

cards {
  id            uuid pk
  profileId     uuid fk
  token         text unique     // 32+ char URL-safe random
  snapshot      jsonb           // frozen, minimal ER payload (see §6)
  publishedAt   timestamptz
  revokedAt     timestamptz
}

card_views { id, cardId fk, viewedAt, uaFamily text }
```

**FactCategory:** `allergy | medication | condition | procedure | implant_device | blood_group | lab_result | vital | vaccination | doctor | facility | other`.
**Critical categories:** `allergy`, `blood_group`, `implant_device`, plus any `medication` flagged as anticoagulant/antiplatelet/insulin/steroid by the normalizer.

---

## 5. AI pipeline

### 5.1 Extraction (per document) — `lib/ai/extract.ts`
1. Load the blob server-side → bytes → inline `Part` (≤ 20 MB) or upload via the Gemini Files API for large PDFs.
2. Call `GEMINI_MODEL_FAST` with:
   - **System prompt**: medical document transcription specialist; extract only what is written; never infer; include a verbatim `sourceQuote` for every fact; expand Indian brand names to generics in `normalized`; decode Rx abbreviations (OD/BD/TDS/QID/HS/SOS/AC/PC); handle Hindi/regional scripts and transliterate the value to English.
   - **`responseMimeType: 'application/json'` + `responseJsonSchema`** generated from the Zod `DocumentExtraction` schema.
   - Ask for bounding boxes as `[ymin, xmin, ymax, xmax]` normalized 0–1000 for image inputs.
3. Validate with Zod. On failure: one repair retry ("return valid JSON matching schema"), then mark the doc `failed`.
4. **Hallucination guard:** drop any fact with an empty `sourceQuote`; for PDFs with a text layer, fuzzy-match `sourceQuote` against the extracted text and lower confidence if not found.
5. Persist `documents.rawExtraction` and `facts` rows.

**Voice notes:** the same call with the audio part; the prompt asks for a transcript plus facts; all facts get `source: 'voice'` and confidence capped at 0.6 so they always require review.

```ts
// lib/ai/schemas.ts (sketch)
export const Fact = z.object({
  category: FactCategory,
  value: z.string(),
  normalized: z.record(z.string()).optional(),
  sourceQuote: z.string().min(1),
  bbox: z.object({ page: z.number().int(), box: z.tuple([z.number(), z.number(), z.number(), z.number()]) }).optional(),
  confidence: z.number().min(0).max(1),
});
export const DocumentExtraction = z.object({
  docType: DocType,
  docDate: z.string().nullable(),       // ISO
  facility: z.string().nullable(),
  doctor: z.string().nullable(),
  language: z.array(z.string()),
  facts: z.array(Fact),
});
```

### 5.2 Consolidation (per profile) — `lib/ai/consolidate.ts`
Triggered when all docs are `extracted|failed`.
1. **Deterministic pre-merge** in TS: group facts by `category` + normalized key (e.g. generic drug name); prefer the most recent `docDate`.
2. **Gemini REASON** receives the grouped facts (text only, not images) and returns a `Consolidation` JSON: final facts with `sourceFactIds`, conflicts, duplicates (same generic from different brands) and stopped/superseded medicines.
3. **Safety check** (`lib/safety/check.ts`):
   - `interaction-rules.ts`: curated table of high-severity pairs by generic/class → `origin: 'rule'`, `severity: 'high'`.
   - `allergy-classes.ts`: maps allergy → drug classes (sulfa, penicillin/beta-lactam, NSAID, aspirin) and flags any current med in that class.
   - Gemini-suggested interactions not in the table → `origin: 'ai'`, labelled "AI-suggested — verify".
4. **Review flags**: set `reviewState='needs_review'` when confidence < 0.75, a conflict exists, the source is voice, or the fact is critical. Otherwise `auto_ok`.
5. Profile status → `needs_review` (or `live`-ready if nothing is flagged, which is rare by design).

### 5.3 Prompt & safety rules
- Gemini never writes treatment advice; prompts explicitly forbid it and the schema has no field for it.
- All Gemini calls are server-only. `GEMINI_API_KEY` is never sent to the client.
- Log only IDs, durations and token counts, never document content.

---

## 6. ER Mode & sharing

- `publishCard(profileId)` (Server Action):
  1. Assert no critical `profile_facts` remain in `needs_review`.
  2. Build the **minimal snapshot**: name, age, sex, blood group, allergies, critical meds, all current meds, conditions, implants, key recent labs (max 5), emergency contacts, `verifiedAt`. **No documents, no images, no DOB (age only).**
  3. Revoke any previous active card; insert a new `cards` row with `token = base64url(randomBytes(24))`.
- `/e/[token]`: Server Component, `export const dynamic = 'force-dynamic'`, `metadata.robots = { index: false }`. Looks up a non-revoked card, renders the snapshot, inserts a `card_views` row (fire-and-forget via `after()`) and optionally emails the owner.
- QR generated server-side as SVG (`qrcode.toString(url, { type: 'svg', errorCorrectionLevel: 'M' })`).
- Exports:
  - `/api/cards/:id/pdf`: `@react-pdf/renderer` A6 card.
  - `/api/cards/:id/lockscreen`: `ImageResponse` at 1080×2340 with the critical strip and QR.

---

## 7. Security & privacy

| Concern | Control |
|---|---|
| AuthN | Auth.js DB sessions (httpOnly, secure cookies); `middleware.ts` guards `(app)` routes |
| AuthZ | Every query goes through `assertOwnsProfile(userId, profileId)`; no client-supplied `userId` is trusted |
| File access | Blob pathnames are random and **never returned to the client**; files are streamed through `/api/documents/[id]/file` after an ownership check. Use private blob access if your Vercel Blob plan supports it |
| Share links | High-entropy tokens, revocable, minimal snapshot, view log, `noindex`, `Referrer-Policy: no-referrer` on `/e/*` |
| Secrets | Vercel env vars only; `.env.local` git-ignored |
| Abuse / cost | Per-user limits: 20 docs per batch, 100 docs/day; checked in DB before extraction |
| Upload safety | MIME sniffing + size limits server-side; PDFs are never rendered as HTML |
| Headers | CSP, `X-Content-Type-Options`, `frame-ancestors 'none'` via `next.config` headers |
| Deletion | Account/profile delete cascades in DB **and** deletes blobs (`del()` on all pathnames) |
| Disclaimer | Shown on the review page, card and ER Mode |

---

## 8. Environment variables (`.env.example`)

```bash
# Database (Neon) — pooled URL for runtime, direct URL for migrations
DATABASE_URL=postgres://...-pooler.../neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgres://.../neondb?sslmode=require

# Auth.js
AUTH_SECRET=            # npx auth secret
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_RESEND_KEY=
AUTH_EMAIL_FROM="MediBridge <no-reply@yourdomain>"

# Gemini
GEMINI_API_KEY=
GEMINI_MODEL_FAST=gemini-flash-latest
GEMINI_MODEL_REASON=gemini-pro-latest

# Storage
BLOB_READ_WRITE_TOKEN=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 9. Deployment (Vercel + Neon)

1. Create the Neon project → install the **Neon integration** on Vercel (auto-creates a DB branch per preview deployment and injects `DATABASE_URL`).
2. Create a Vercel Blob store → `BLOB_READ_WRITE_TOKEN` is injected.
3. Add Google OAuth credentials; authorized redirect: `https://{domain}/api/auth/callback/google` (+ localhost).
4. Add the Resend key and verify the sending domain.
5. Build command: `npm run build`; migrations: `npm run db:migrate` (run in CI or the Vercel build step against `DATABASE_URL_UNPOOLED`).
6. Route config: `export const maxDuration = 60` on `extract` and `consolidate` routes (raise if needed and allowed by the plan).

### npm scripts
```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "db:studio": "drizzle-kit studio",
  "db:seed": "tsx scripts/seed-demo.ts"
}
```

---

## 10. Testing
- **Unit (Vitest):** safety rule engine, allergy-class mapping, consolidation pre-merge, token generation, Zod schemas.
- **AI eval set:** `tests/fixtures/docs/` with ~30 anonymised/synthetic documents plus expected facts JSON; `npm run eval` reports field-level precision/recall. Never commit real patient data.
- **E2E (Playwright, optional):** sign in → upload fixture → review → publish → open `/e/{token}`.
- **Demo seed:** `npm run db:seed` creates the "Rajesh Kumar" demo profile with a known interaction (clopidogrel + omeprazole) and a blood-group conflict.
