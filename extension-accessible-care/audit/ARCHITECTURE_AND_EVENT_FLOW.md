# CareSetu Accessible Extension — Architecture, Event Flow, Access Matrix & Rollback

## 1. Architecture & Event Flow Diagram

```
+-----------------------------------------------------------------------------------+
|                               EXISTING READ-ONLY SYSTEM                           |
|  web/ (React 19 + Vite, /public/firebase-messaging-sw.js, tokens.css)             |
|  backend/ (FastAPI, PostgreSQL/SQLite, /api/v1/*, /api/emergency/*, /api/chat)     |
|  firestore.rules (Firebase project: caresetu-77376)                               |
|  [MISSING] android/ (Kotlin / Jetpack Compose source not on disk)                 |
+-----------------------------------------------------------------------------------+
                                        ^
                   (Review-Only Patches in proposed_patches/ — NOT applied)
                                        |
+-----------------------------------------------------------------------------------+
|                  ISOLATED EXTENSION: extension-accessible-care/                   |
|                                                                                   |
|  [Feature Flags: DEFAULT OFF]  --> When OFF: Core CareSetu stays 100% untouched   |
|                                                                                   |
|  1. Accessible Web Sandbox (src/screens/ · Port 5179 / 4179 · WCAG 2.2 AA)        |
|     - MyDayScreen (Elder + A07 Two Elders + Check-In + Urgent SOS)                |
|     - FamilyTodayScreen (Selected Elder, Filters, Scoped Caretaker, Handover, 02) |
|     - CommunicationBoardScreen (A03 8 Tiles + Pain Loc + Favs + A09 Tactile)      |
|     - AccessibilityPracticeScreen (A01-A06 Separate Receive/Send + Onboarding)    |
|     - ResponseDetailsScreen (10 Timeline, Missed Arrival, V2 Places, Offline SOS) |
|     - CareRecordsDevicesScreen (05/06 Stock, 14 Vitals, 18 Card, A08/A10-A15, V8) |
|                                                                                   |
|  2. Typed Extension Adapter & Bridges (src/adapters/)                             |
|     - careSetuAdapter.ts (operationId idempotency, expectedVersion 409, isolation) |
|     - voiceTtsAdapter.ts (EN/HI/MR TTS + STT error fallbacks + A09 pulses)        |
|     - deviceBridgeAdapter.ts (Bluetooth button/stick emulator + duplicate guard)  |
|                                                                                   |
|  3. Python FastAPI Adapter (python_adapter/app/extension_router.py)               |
|     - Lock-protected Invite Redemption Race (02)                                  |
|     - Atomic Dose Confirmation + Single Stock Effect (05/06)                      |
|     - AES-256-GCM + HKDF-SHA256 Separate Backup & Key Rotation (V8)               |
|                                                                                   |
|  4. Firestore Rules Emulator Suite (rules_tests/test_rules.mjs)                   |
|  5. Provisional Kotlin Contracts (android_provisional/*.kt) [Android Missing]     |
+-----------------------------------------------------------------------------------+
```

### Primary End-to-End Event Flow (With Failure & Offline Recovery)
1. **Elder Help / Task / Handover:**
   `Actor Action (Elder / Caregiver / Caretaker)` → `Attach operationId + expectedVersion` → `Verify active membership & familyId & role` →
   - **Online Success:** Commit state increment (`version + 1`), record `serverTime (Asia/Kolkata)`, emit tactile feedback (`1 short = recorded`, `2 short = accepted`), preserve original owner until acceptance.
   - **Stale Conflict (`409`):** Reject write, reload latest server owner/version, explain change cleanly.
   - **Offline:** Mark locally `pending_offline` (do NOT falsely show confirmed), keep local alarm/dialer `tel:112` & prefilled `sms:` available, reconcile cleanly on reconnect without overwriting newer remote decisions.

---

## 2. Role & Consent Access Matrix

| Domain / Resource | `older_adult` (Elder) | `caregiver` (Family Caregiver) | `caretaker` (Scoped Duty Role) | Cross-Family (`familyB`) | Public / Unauthenticated |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Daily My Day & Check-In (`03`, `07`) | Read + Confirm Own Action / Check-In | Read + Manage Schedule | **Assigned Tasks Only** | **DENIED (403)** | **DENIED (401/403)** |
| Task Handover Offer / Accept (`17`, `V7`) | **DENIED (403)** | Offer (if owner) / Accept / Decline | Offer (if owner) / Accept assigned only | **DENIED (403)** | **DENIED (401)** |
| Medicines & Stock (`05`, `06`) | Read + Log Consented Confirmation | Read + Confirm + Refill Ledger | **DENIED (403)** | **DENIED (403)** | **DENIED (401)** |
| Private Wellness Diary (`15`) | Read / Author Own Private Notes | Read Shared Entries Only (`sharedWithFamily`) | **DENIED (403)** | **DENIED (403)** | **DENIED (401)** |
| Clinical Vitals Summary (`14`) | Read Own | Read Real / Consented (Excludes Simulated) | **DENIED (403)** | **DENIED (403)** | **DENIED (401)** |
| Emergency Medical Card (`18`, `V5`) | Read Own | Read / Edit / Revoke Consent (`edit_medical_card`) | **DENIED (403)** | **DENIED (403)** | **DENIED (401)** |
| Encrypted Record Book / AES-256 Backup (`V8`) | **DENIED (403)** | Read / Export / Isolated Restore (`export_backup`) | **DENIED (403)** | **DENIED (403)** | **DENIED (401)** |

---

## 3. Documented Commands & Explicit Rollback Plan

### Documented Verification Commands (Extension)
- Python FastAPI & AES-256-GCM contracts:
  ```powershell
  cd extension-accessible-care\python_adapter
  $env:PYTHONDONTWRITEBYTECODE="1"
  $env:PYTHONPATH=(Get-Location).Path
  C:\Users\Prajwalit\OneDrive\Desktop\CareSetuai\backend\.venv\Scripts\python.exe -m pytest -v
  ```
- Extension Web Typecheck, Lint, Vitest, Build & Playwright + Axe:
  ```powershell
  cd extension-accessible-care
  npm run typecheck
  npm run lint
  npm run test:run
  npm run build
  npm run test:e2e
  ```
- Firestore Emulator Security Rules:
  ```powershell
  firebase emulators:exec --project caresetu-demo-test --only firestore "node test_rules.mjs"
  ```

### Explicit Rollback Plan
Because **no original files in `web/`, `backend/`, `ElderCare/`, or `firestore.rules` were modified** and all new work resides inside `extension-accessible-care/`:
1. **Zero-Cost Instant Disable:** Leave `EXTENSION_DEFAULT_FLAGS.extensionEnabled = false` (or click *"Turn OFF & Return to Familiar Controls"*).
2. **Full Extension Removal (if undesired):** Simply delete the single folder `extension-accessible-care/`. Zero `git reset`, database rollback, or dependency cleanup is needed in the original workspace.
3. **If Review Patches Are Later Applied:** Reverse any authorized patch using `git checkout -- backend/app/main.py web/src/App.tsx firestore.rules`.
