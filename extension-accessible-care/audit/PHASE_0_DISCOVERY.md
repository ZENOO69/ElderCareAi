# Phase 0 — Read-Only Audit, Discovery & Baseline Report

**Date:** 2026-12-27  
**Workspace Root:** `C:\Users\Prajwalit\OneDrive\Desktop\CareSetuai`  
**Git Branch & Revision:** `main` @ `4ee4d36ac0984afde939271f04e624541b924204`  
**Remote Repository:** `https://github.com/ZENOO69/ElderCareAi.git`  
**Baseline Working Tree:** Clean (`git status --short` empty; zero modifications made to original project files).  
**Before File Manifest:** Recorded `165` original files (excluding `.git`, `node_modules`, `.venv`, `dist`, `__pycache__`, `playwright-report`, `test-results`) with byte sizes, UTC mtimes, and SHA-256 checksums in `audit/before_manifest.json`.

---

## 1. Repository & Project Inventory

| Layer | Status | Root Path | Framework & Verified Versions | Authoritative Contract / Spec |
| :--- | :--- | :--- | :--- | :--- |
| **Android App** | **MISSING** | Not present (`CareSetuai/`, Git history, and `AndroidStudioProjects/` checked; `adb` missing) | Expected Kotlin, Jetpack Compose, MVVM, Hilt, Firebase Auth/Firestore/FCM, Maps/Places, TTS, Accelerometer/Gyro | None on disk; provisional Kotlin contracts placed in `android_provisional/` |
| **Web Frontend** | **Present (Read-Only)** | `web/` | React `19.3.1`, TypeScript `5.9.3`, Vite `8.4.3`, Tailwind CSS `4.3.5`, React Router `7.18.8`, TanStack Query `5.108.9`, React Hook Form + Zod, `openapi-fetch` `0.17.0`, Firebase JS SDK `13.5.1`, Lucide, Vitest `5.1.2`, Playwright `1.66.1`, `@axe-core/playwright` `4.14.1` | `web/src/api/schema.d.ts` (generated from `backend/openapi.json`) |
| **Backend API** | **Present (Read-Only)** | `backend/` | Python `3.11.9`, FastAPI `0.168.3`, Pydantic `2.14.4`, SQLAlchemy `2.1.10`, Alembic `1.20.1`, `psycopg` `3.3.10`, `cryptography` `45.0.7` (Fernet), `firebase-admin` `6.9.0`, `httpx` `0.28.1`, `pytest` `8.4.2` | `backend/openapi.json` (exported FastAPI schema) |
| **Firebase Rules / Indexes** | **Rules Present / Indexes Missing** | Root `firestore.rules`; no `firestore.indexes.json` | Cloud Firestore rules v2 (`isSignedIn`, `isActiveMemberDoc`, `belongsToHousehold`, `isCaregiver`) | `firestore.rules` |
| **Planning Drafts & Fixtures** | **Reference Only** | `ElderCare/` | Draft OpenAPI `openapi.draft.json`, examples `today.json`, `handover.json`, `AGENTS.md` | Non-authoritative historical draft |

---

## 2. Environment & Identity Alignment (Secrets Redacted)

| Configuration Source | Observed Project / Environment | Secret Status (Redacted) |
| :--- | :--- | :--- |
| `backend/.env` | `APP_ENV=development`, `FIREBASE_PROJECT_ID=caresetu-77376`, SQLite local, NVIDIA NIM base URL | `NVIDIA_API_KEY` `<SET>`, `CARE_ENCRYPTION_KEY` `<SET>`, `TWILIO_*` `<UNSET>` |
| `backend/.env.production.local` | `APP_ENV=production`, `FIREBASE_PROJECT_ID=caresetu-77376`, `PUBLIC_FRONTEND_URL=https://elder-care-ai-web.onrender.com`, PostgreSQL (Singapore) | `DATABASE_URL` `<SET>`, `FIREBASE_SERVICE_ACCOUNT_JSON` `<SET>`, `NVIDIA_API_KEY` `<SET>`, `CARETAKER_ACCESS_CODE` `<SET>` |
| `web/.env.local` | `VITE_FIREBASE_PROJECT_ID=caresetu-77376`, `VITE_FIREBASE_AUTH_DOMAIN=caresetu-77376.firebaseapp.com`, `VITE_USE_LIVE_API=true`, `VITE_API_BASE_URL=https://eldercareai-backend.onrender.com` | `VITE_FIREBASE_API_KEY` `<SET>`, `VITE_GOOGLE_MAPS_API_KEY` `<SET>`, `VITE_FIREBASE_VAPID_KEY` `<SET>` |
| **Android `google-services.json`** | **UNVERIFIED (Missing Android Project)** | Cannot confirm Firebase project, auth tenant, UID namespace, or package SHA fingerprints. **Live Android-to-Web connection remains BLOCKED until supplied.** |

### Critical Security & Identity Boundary Note
- `backend/app/services/auth.py` currently verifies custom HMAC-signed session tokens (`cs.*`) or Firebase ID tokens (`verify_firebase_jwt`). However, `_lookup_member_by_firebase` falls back to matching `UserAccount.email == email` if `firebase_uid` is not yet stored on the account row.
- Per project rules, **new extension modules must NEVER auto-link accounts across environments or merge identities by email match**, must verify explicit `familyId` + `firebaseUid` + `role` claims, and must block any cross-client write if the Android project targets a different Firebase tenant/project.

---

## 3. Isolated Baseline Verification Results

All baseline commands were executed inside an isolated disposable copy (`scratch/baseline-sandbox/`) using synthetic configuration so zero files, caches, `.pyc` files, or build artifacts were written into the original workspace directories.

| Check | Exact Command Executed (in `baseline-sandbox`) | Outcome | Details |
| :--- | :--- | :--- | :--- |
| **Backend pytest** | `pytest -v -o cache_dir="...\pytest_cache"` (with `PYTHONDONTWRITEBYTECODE=1`, `APP_ENV=test`) | **PASS** | `21 passed, 1 warning in 6.88s` |
| **Web TypeScript + ESLint + Vitest + Build + Playwright E2E** | `npm ci --no-audit --no-fund && npm run typecheck && npm run lint && npm run test:run && npm run build && npm run test:e2e` | **PASS** | `tsc -b --noEmit` PASS; `eslint .` PASS; `vitest`: `17 passed (19.82s)`; `vite build` (`830ms`); Playwright (`app.spec.ts` + `@axe-core/playwright`): `11 passed (27.9s)` |
| **Firestore Rules Emulator** | `firebase emulators:exec --project caresetu-demo-test --only firestore "node probe.cjs"` | **PASS** | Cloud Firestore Emulator `v1.23.0` booted with copied `firestore.rules` (`Script exited successfully (code 0)`) |
| **Android Gradle / Instrumentation** | — | **BLOCKED** | Android source directory (`android/`) and `adb` are absent |

---

## 4. Service-Worker & Architecture Safety Boundaries

1. Original `web/public/` already registers `firebase-messaging-sw.js` and MSW `mockServiceWorker.js` on root scope (`/`). `extension-accessible-care/` **must not** register any Service Worker on `/` or interfere with push routes.
2. Original backend stores canonical records in PostgreSQL (dev: SQLite) via FastAPI and mirrors household documents to Firestore (`households/{id}/tasks/{id}`, `members/{id|uid}`, `wellness/{id}`, `record_book/{id}`, `emergencies/{id}`, `sos_alerts/{id}`, `push_tokens/{id}`).
3. Identified pre-existing functional & traceability gaps (`01–22`, `A01–A15`, `V1–V8`) being addressed in isolation:
   - Missing distinct scoped **Caretaker** RBAC role (`Assignment alone grants no full medical access`).
   - Missing single-use atomic expiring invitation codes (`02`).
   - Missing **Medicines**, **Canonical Dose Occurrences**, and **Single-Effect Stock & Refill Ledger** (`05`, `06`).
   - Missing **Daily Safety Check-In** schedule separate from SOS (`07`) and **I Am Coming / Reported Arrival / Missed-Arrival Handoff** timeline separation (`10`, `V3`).
   - Missing structured **Google Places** (hospitals, clinics, pharmacies) + quota/API-error fallback (`11`, `V2`).
   - Missing structured **Vitals** (`14`), **Communication Board & Profiles A01–A15** (`A01–A15`), **Optional Home Safety / OCR / Passport / Wellbeing / Scam / Wearables** (`A10–A15`).
   - **V8 AES-256-GCM Encrypted Backup:** Existing codebase uses Fernet (`AES-128-CBC + HMAC-SHA256`) on wellness/profile fields (`RecordBookEntry` SHA-256 chained), NOT an independent AES-256-GCM backup archive & restore workflow. Keeping existing `V8` marked **Unconfirmed** and implementing full AES-256-GCM + key-rotation + isolated restore inside `extension-accessible-care/python_adapter/`.
