# API Leakage and Bugs Report

## Overview
This report documents API leakage, security issues, and bugs found in the MediBridge codebase.

## Bugs

### 1. `ageFromDob` uses hardcoded reference date
**File:** `lib/format.ts:24`
**Issue:** The `ageFromDob` function has a default parameter `now = new Date("2026-12-01")`, which fixes the reference date to December 1, 2026. Since the current date is December 3, 2026, age calculations will always be based on this fixed past date, producing incorrect ages.
**Impact:** Ages displayed in the UI will be consistently wrong (off by ~3 days at current date, growing over time).
**Fix:** Change default to `new Date()` or require caller to pass the current date.

### 2. `deleteProfile` doesn't handle file deletion failures
**File:** `lib/data/actions.ts:192-200`
**Issue:** The `deleteProfile` function calls `deleteFiles` to remove stored files from Vercel Blob, but if the file deletion fails (e.g., network error, permissions), the function still proceeds to delete the profile from the database. This leaves orphaned files in storage while the database record is gone.
**Impact:** Data loss — stored documents disappear from storage without a trace; users may lose their uploaded files.
**Fix:** Check the return value of `deleteFiles` and either throw an error or abort the profile deletion if files can't be removed.

### 3. `pollProcessingStatus` has a race condition with consolidation
**File:** `lib/data/actions.ts:41-75`
**Issue:** The consolidation claiming logic checks `or(isNull(profiles.consolidationStartedAt), lt(profiles.consolidationStartedAt, staleBefore))` to determine if a poll can claim consolidation. However, there's a time window where two concurrent polls could both pass this check before either updates the profile, potentially leading to duplicate consolidation attempts.
**Impact:** Duplicate consolidation runs, potential race conditions in database updates.
**Fix:** Use a more robust atomic claim mechanism, such as a dedicated "consolidation lock" table or a database-level `FOR UPDATE` lock.

### 4. `city` field dropped in `buildSnapshot`
**File:** `lib/snapshot.ts:56-70`
**Issue:** The `buildSnapshot` function hardcodes `city: null` in the returned `CardSnapshot`, even though the `Profile` type includes a `city` field and extracted facts may contain city information. The PRD mentions "No original documents and no date of birth" in the published card, but city is not called out as something to exclude.
**Impact:** City information from documents is silently dropped; the emergency card loses location context.
**Fix:** Include city in the snapshot if available (e.g., from facts with city/locality data).

### 5. `resolveConflict` manually passes `normalized: null` to `canonicalBloodGroup`
**File:** `lib/data/actions.ts:116`
**Issue:** In the manual conflict resolution path, `canonicalBloodGroup({ value: parsed.choice.value, normalized: null })` is called. While the function handles `null` normalized via `const n = fact.normalized ?? {}`, this is a type inconsistency and the `null` passage could mask future bugs if the function's internal logic changes.
**Impact:** Minor — works at runtime but is poor code hygiene.
**Fix:** Pass an empty object `{}` instead of `null`, or adjust the type handling.

### 6. `tokens.ts` missing `server-only` import
**File:** `lib/tokens.ts:1-6`
**Issue:** The file lacks `import "server-only"` at the top, unlike most other library files. While its functions (`newShareToken`, `looksLikeShareToken`, `uaFamily`) don't currently access secrets, the `newShareToken` function uses `randomBytes` from Node.js crypto, which is a server-side operation. The absence of `server-only` makes the intent unclear and could allow accidental client-side execution.
**Impact:** Potential security concern if the file is ever imported on the client; inconsistent with codebase patterns.
**Fix:** Add `import "server-only"` at the top of the file.

### 7. `BLOB_READ_WRITE_TOKEN` missing from `.env.local`
**File:** `.env.local` / `.env.example`
**Issue:** The `.env.local` file references `BLOB_STORE_ID` but does not include `BLOB_READ_WRITE_TOKEN`, which is required for Vercel Blob operations. The `storeFile` function in `lib/storage.ts:34` calls `put` from `@vercel/blob` which needs this token. Additionally, Vercel project OIDC must be enabled for the "development" environment.
**Impact:** File uploads (prescriptions, lab reports, etc.) fail entirely; users cannot upload documents.
**Fix:** Add `BLOB_READ_WRITE_TOKEN=` to `.env.local` with the token from the Vercel dashboard, and configure OIDC in the Vercel project settings for the development environment.

## API Leakage / Security

### 1. `getErSnapshot` token validation overly permissive
**File:** `lib/data/index.ts:205-214`
**Issue:** The `looksLikeShareToken` function uses regex `/^[A-Za-z0-9_-]{20,64}$/` which allows tokens with underscores and hyphens. While `newShareToken()` generates base64url tokens (which can contain `-` and `_` as URL-safe alternatives), the regex could potentially match tokens generated by other systems or manual input, reducing the effective security of the share token validation.
**Impact:** Slightly weakened token validation, but the 20-64 character range and base64url character set still provide strong security in practice.
**Fix:** Tighten the regex to only allow base64url-safe characters: `/^[A-Za-z0-9+/=_-]{20,64}$/` — though base64url already uses `-` and `_`, so the current regex is reasonable.

### 2. `shareUrl` construction reveals token pattern
**File:** `lib/data/index.ts:239` and `app/api/cards/[id]/qr/route.ts`
**Issue:** The `findOwnedCard` function constructs `shareUrl` as `${appOrigin()}/e/${token}`, and the QR code endpoint returns an SVG QR code encoding this URL. The token is a 24-byte base64url string, which is unguessable, but the URL structure `/e/{token}` is predictable.
**Impact:** The token format is exposed, but the token itself is cryptographically random and 32 characters of base64url, making brute-force infeasible.
**Fix:** No change needed — this is intentional design for the ER mode public API.

### 3. `NEXT_PUBLIC_APP_URL` used in URL construction
**File:** `lib/format.ts:63-64` and throughout the codebase
**Issue:** `appOrigin()` reads `process.env.NEXT_PUBLIC_APP_URL`, which is explicitly documented as "the only public env var." This is used to construct card share URLs (`/e/{token}`). Since this env var is marked as public by design, this is not a leakage.
**Impact:** None — this is intentional and documented.
**Fix:** No change needed.

## Summary
The most significant bugs are:
1. **`deleteProfile` file deletion failure** — can cause data loss (files deleted from storage but profile remains, or vice versa)
2. **`ageFromDob` hardcoded date** — produces incorrect ages in the UI
3. **Vercel Blob OIDC not configured for development environment** — file uploads fail with "OIDC is enabled for this project, but not for the 'development' environment" error (see `lib/storage.ts:34`). The `BLOB_READ_WRITE_TOKEN` is required but may not be set, and Vercel project OIDC settings need the development environment configured.

The API leakage issues are mostly by design (share token structure, public app origin) and don't represent actual security vulnerabilities given the cryptographic strength of the tokens used.