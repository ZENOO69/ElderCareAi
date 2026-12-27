# Review-Only Integration Patch Guide

**IMPORTANT:** None of the patches in this directory have been applied to original CareSetu files. All original source trees remain **100% unmodified** (`INTEGRATION PENDING`).

---

## Patch 01 — `01-backend-mount-extension-router.patch`
- **Target File:** `backend/app/main.py`
- **Reason:** Mounts `/api/v1/ext/*` FastAPI extension endpoints (atomic dose + single stock deduction, single-use invite lock, scoped Caretaker RBAC, V8 AES-256-GCM backup) strictly behind an opt-in environment variable (`APP_ENABLE_ACCESSIBLE_EXTENSION=false` by default).
- **Blast Radius:** Zero impact when flag is `false`. When enabled, binds additional routes under `/api/v1/ext` only; existing `/api/v1`, `/api/chat`, and `/api/emergency` routers stay untouched.
- **Risks:** In-memory state in `ExtensionSandboxState` must be replaced by Alembic SQLAlchemy tables before multi-worker Cloud deployment.
- **Rollback:** `git checkout -- backend/app/main.py` or keep `APP_ENABLE_ACCESSIBLE_EXTENSION=false`.
- **Required Tests:** `pytest` full backend suite (`21` baseline + `5` extension contract tests).

---

## Patch 02 — `02-web-opt-in-route.patch`
- **Target File:** `web/src/App.tsx`
- **Reason:** Exposes an optional opt-in route for caregivers/elders to launch accessible CareSetu tools only when `VITE_ENABLE_ACCESSIBLE_EXTENSION=true`.
- **Blast Radius:** Zero visual, bundle, or Service Worker impact when unset (`false` by default).
- **Risks:** Must import extension bundle via isolated Vite build/subpath or microfrontend wrapper so CSS tokens do not collide with `web/src/styles/tokens.css`.
- **Rollback:** `git checkout -- web/src/App.tsx`.
- **Required Tests:** Web `typecheck`, `lint`, `vitest` (`17` baseline), `playwright` (`11` baseline) with flag OFF and ON.

---

## Patch 03 — `03-firestore-rules-scoped-caretaker-and-invites.patch`
- **Target File:** `firestore.rules`
- **Reason:** Adds explicit `isScopedCaretaker(householdId)` helper distinguishing assignment-only caretakers from full caregivers (`record_book` / `care_profiles` denied) and locks `invitations/{code}` writes exclusively to the server Admin SDK transaction (`allow write: if false`).
- **Blast Radius:** Additive rules only; existing `caregiver` and `older_adult` rules remain intact.
- **Risks:** Deploying new queries without matching composite indexes requires creating `firestore.indexes.json` before production deploy.
- **Rollback:** Restore prior `firestore.rules` via `firebase deploy --only firestore:rules`.
- **Required Tests:** Run `extension-accessible-care/rules_tests/test_rules.mjs` against Firebase Firestore Emulator.
