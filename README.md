# MediBridge

MediBridge turns a pile of prescriptions, lab reports, and discharge papers into a verified one-page emergency card. A doctor scans the QR code and sees allergies, blood thinners, implants, and blood group first.

It organises information the family already has. It does not diagnose or recommend treatment.

## How it works

1. **Sign in** with Google or an email link.
2. **Add a person** — yourself or a family member (name, date of birth, sex, relation).
3. **Upload** photos or PDFs (JPG, PNG, HEIC, WebP, or PDF, up to 10 MB each, 20 per batch). You can also record a voice note of up to 2 minutes for anything the papers leave out.
4. **Read.** Each file is extracted on its own. Gemini returns only what is written, with a verbatim quote and a confidence score. Facts without a source quote are dropped.
5. **Verify.** Facts are grouped, duplicates are merged, and disagreements (for example two blood groups) are shown side by side. A fixed rule table flags high-risk medicine pairs, such as clopidogrel with omeprazole. Other interaction notes are labelled "AI-suggested — verify". You confirm, edit, or reject anything that needs a look. The card cannot be published while a critical fact (allergy, blood thinner, implant, blood group) is still unreviewed.
6. **Share.** Publishing freezes a small snapshot: name, age, sex, blood group, allergies, medicines, conditions, implants, a few recent labs, and emergency contacts. No original documents and no date of birth. The QR code opens `/e/{token}` with no login. You can copy the link, download a printable card or lock-screen image, and revoke the link so the old QR stops working.

Someone who scans the code sees the critical strip first, then conditions, current medicines, recent labs, and tap-to-call contacts. The page is not indexed. Each view is logged so the owner can see when the card was opened.

## Features

- Profiles for more than one person (self and family).
- Camera capture, file upload, and a voice note.
- Handwriting, mixed English and Indian languages, and Indian brand names mapped to generic names (Ecosprin → aspirin, Clopilet → clopidogrel).
- Every fact is tied to the line it came from, with a confidence label.
- Conflict resolution when two documents disagree.
- Drug-interaction and allergy-class alerts. High-severity pairs come from a deterministic rule table.
- Publish gate for critical facts.
- Emergency card, QR code, public ER Mode, printable PDF, and lock-screen image.
- Revocable share link and a recent-views list.
- Private file storage. Documents are served only to the signed-in owner, never by a public blob URL.

## Setup

You need Node.js and npm. Do not use yarn, pnpm, or bun in this repo.

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string (`sslmode=require`) |
| `DATABASE_URL_UNPOOLED` | Neon **direct** connection string, used for migrations |
| `AUTH_SECRET` | `npx auth secret` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google Cloud OAuth client. Authorized redirect: `http://localhost:3000/api/auth/callback/google` |
| `AUTH_RESEND_KEY` | [Resend](https://resend.com) API key |
| `AUTH_EMAIL_FROM` | A sender Resend is allowed to use, for example `MediBridge <no-reply@yourdomain>` |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com) |
| `GEMINI_MODEL_FAST` | Flash-class model for per-document extraction. Default in `.env.example`: `gemini-flash-latest` |
| `GEMINI_MODEL_REASON` | Pro-class model for consolidation. Default: `gemini-pro-latest` |
| `BLOB_READ_WRITE_TOKEN` | A **private** Vercel Blob store |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` locally. This is the only public env var; it is the origin encoded in the QR code |

Create the tables, then start the app:

```bash
npm run db:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in, and add a person.

### Demo profile

To load the Rajesh Kumar sample (sulfa allergy, clopidogrel + omeprazole, and a B+ / O+ blood-group conflict) onto an account:

```bash
npm run db:seed -- you@example.com
```

Use the same email you sign in with. If that user does not exist yet, the seed creates them.

### Other commands

```bash
npm run build        # production build
npm run lint
npm run typecheck
npm run test         # safety rules, merge, and card snapshot
npm run db:generate  # after editing lib/db/schema.ts
npm run db:studio    # browse the database
```

Product detail lives in `PRD.md`, `architecture.md`, and `design.md`.
