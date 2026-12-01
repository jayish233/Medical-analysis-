# CLAUDE.md — MediBridge

Guidance for Claude Code working in this repository. **Read `PRD.md`, `architecture.md` and `design.md` before starting any feature.** This file holds the rules; those files hold the details.

## What this is
MediBridge: a Gemini-powered web app that turns messy medical documents (photos, PDFs, voice notes) into a **verified** emergency health card with a QR code that opens a public ER Mode page. Built for a hackathon, so ship working vertical slices and keep the demo path polished.

## Stack (do not swap without asking)
- **Next.js App Router + TypeScript**, package manager **npm** (never yarn/pnpm/bun)
- **Tailwind CSS v4 + shadcn/ui**, icons from **lucide-react**
- **Neon Postgres** via `@neondatabase/serverless` + **Drizzle ORM** / `drizzle-kit`
- **Auth.js v5** (`next-auth`) + `@auth/drizzle-adapter`: Google + Resend magic link, DB sessions
- **Gemini** via `@google/genai` (server-only)
- **Vercel Blob** for files, **Zod** for all validation
- Deployed on **Vercel**

## Commands
```bash
npm run dev          # local dev
npm run build        # must pass before calling a task done
npm run lint
npm run typecheck
npm run test         # vitest
npm run db:generate  # after editing lib/db/schema.ts
npm run db:migrate
npm run db:seed      # demo profile "Rajesh Kumar"
```

## Build order (milestones, see PRD §12)
M1 scaffold + auth + DB → M2 upload + storage → M3 Gemini extraction → M4 consolidation + safety → M5 review UI → M6 card + QR + ER Mode → M7 landing + polish + seed.
Finish and verify each milestone before starting the next. Update the checklist at the bottom of this file as you go.

## Non-negotiable rules

### Security & privacy (health data)
- Every DB query on user data must be scoped by the session user. Use `requireUser()` and `assertOwnsProfile()` from `lib/authz.ts`; never trust a `userId` from the client.
- **Never** send Blob URLs or pathnames to the client. Serve files only via `/api/documents/[id]/file` after an ownership check.
- **Never** log document contents, extracted facts or Gemini responses. Log IDs, timings and token counts only.
- `GEMINI_API_KEY` and all secrets are server-only. Nothing secret gets a `NEXT_PUBLIC_` prefix.
- `/e/[token]` must set `robots: noindex`, `Referrer-Policy: no-referrer`, and render only the card **snapshot**, never live profile data or documents.
- Account/profile deletion must delete DB rows **and** blobs.

### AI correctness
- All Gemini calls use **structured output** (`responseMimeType: 'application/json'` + JSON schema from Zod) and are **validated with Zod** before saving.
- Every fact **must** have a non-empty `sourceQuote`. Drop facts without one.
- Voice-note facts, conflicts, confidence < 0.75 and all critical categories → `needs_review`.
- Publishing is blocked while any critical fact is unreviewed.
- Prompts must forbid inference and treatment advice. The app organises information; it never diagnoses or recommends.
- High-severity interactions come from the **deterministic rule table** in `lib/safety/interaction-rules.ts`. AI-found interactions are labelled `origin: 'ai'` and shown as "AI-suggested — verify".
- Model IDs come from env (`GEMINI_MODEL_FAST`, `GEMINI_MODEL_REASON`); don't hardcode them.

### Design
- Use the tokens in `design.md` §10 / `app/globals.css`. No ad-hoc hex values.
- **Red (`critical`) is only for danger**: allergies, blood thinners, implants, high-severity alerts. Never use it for buttons or decoration.
- Headlines use the serif display font only on marketing pages and the card title.
- Touch targets ≥ 44 px, visible focus states, and never colour alone to convey meaning.
- Show the medical disclaimer on review, card and ER pages.

### Code style
- Server Components by default; add `"use client"` only where interaction needs it.
- Mutations go through Server Actions or Route Handlers that validate input with Zod.
- Keep AI logic in `lib/ai/`, safety logic in `lib/safety/`, DB in `lib/db/`. Pages stay thin.
- Use `export const maxDuration = 60` on long-running AI route handlers.
- Type everything; no `any`. Prefer small, named functions.
- Never commit real patient documents. Test fixtures must be synthetic or fully anonymised.

## Definition of done (per task)
1. `npm run typecheck && npm run lint && npm run build` pass.
2. Relevant Vitest tests added/updated and passing (rule engine, schemas, merge logic).
3. The happy path was manually exercised in the browser.
4. No secrets, PHI or Blob URLs leak to the client or logs.

## Progress checklist
Backend for M1–M6 is written and passes typecheck/lint/test/build, but is **not yet verified** against real Neon/Gemini/Blob or in the browser (waiting on env keys). Tick a box only after that.
Frontend still to wire: upload screen → `POST /api/documents` (one file per request, `profileId` + `file`), real voice recording (MediaRecorder), QR via `/api/cards/[id]/qr`, and remove hardcoded fixture IDs (settings contacts, header "Cards" link, `generateStaticParams`).

- [ ] M1 Scaffold, Tailwind tokens, shadcn, Auth.js (Google + email), Neon + Drizzle, protected layout
- [ ] M2 Upload UI, Blob storage, `documents` rows, file proxy route
- [ ] M3 Extraction route, Zod schemas, prompts, facts saved with sourceQuote/bbox/confidence
- [ ] M4 Consolidation, rule-based interactions, allergy-class conflicts, review flags
- [ ] M5 Review screen with SourceViewer highlight, confirm/edit/reject, conflict resolution, publish gate
- [ ] M6 Publish card, QR, `/e/[token]` ER Mode, PDF + lock-screen export, revoke, view log
- [ ] M7 Landing page (see Canva reference in design.md), demo seed, deploy to Vercel
