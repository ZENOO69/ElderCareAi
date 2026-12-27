# CareSetu Accessible Extension (`extension-accessible-care/`)

**Status:** Isolated, Default-OFF Accessible Care Extension built without modifying a single file inside `web/`, `backend/`, `ElderCare/`, or root project configurations.

## What Is Included
- **6 Accessible Screens (`src/screens/`):** `MyDayScreen`, `FamilyTodayScreen`, `CommunicationBoardScreen`, `AccessibilityPracticeScreen`, `ResponseDetailsScreen`, `CareRecordsDevicesScreen`.
- **Default-OFF Feature Flags (`src/flags/featureFlags.ts`):** Zero active UI or Service Worker side effects until explicitly opted in.
- **FastAPI Extension Router & AES-256-GCM Crypto (`python_adapter/`):** Atomic dose confirmations (single stock effect), concurrent invite redemption lock, scoped Caretaker RBAC, incident missed-arrival follow-up, and separated AES-256-GCM backup with HKDF key rotation and isolated restore.
- **Firestore Security Rules Tests (`rules_tests/test_rules.mjs`):** Automated verification against Cloud Firestore Emulator.
- **Provisional Android Kotlin Interfaces (`android_provisional/`):** Typed Compose/Hilt/Retrofit/Sensor contracts (Android repo missing from workspace).
- **Review-Only Connection Patches (`proposed_patches/`):** Minimum opt-in integration diffs ready for manual team authorization (not applied).
- **Implementation Report & PDF (`output/CareSetu_Implementation_Report.pdf` & `.html` / `.md`).**

## First-Run Guide
1. Run the isolated interactive sandbox locally on port `5179`:
   ```powershell
   cd extension-accessible-care
   npm install --no-audit --no-fund
   npm run dev
   ```
2. Open `http://localhost:5179`.
3. Click **Activate Accessible Care Tools (Local Extension)** to opt in, test **Synthetic Family A / B**, switch roles (**Dadaji Arvind Sharma Elder / Prajwalit Caregiver / Suresh Caretaker**), or click **Turn OFF & Return to Familiar Controls** at any time.
