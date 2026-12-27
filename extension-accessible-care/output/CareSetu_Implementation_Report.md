# CareSetu (ElderCare AI) — Accessible Extension Implementation & Verification Report

**Report Date:** December 27, 2026  
**Workspace Revision:** `4ee4d36ac0984afde939271f04e624541b924204` (`main` branch, `ZENOO69/ElderCareAi`)  
**Extension Directory:** `extension-accessible-care/` (isolated, default-OFF)  
**Original Files Integrity:** `165 / 165` original files verified byte-for-byte unchanged via SHA-256 (`0` modified, `0` deleted, `0` stashed)

---

## Table of Contents
1. [Plain-English Status Summary](#1-plain-english-status-summary)
2. [What Stayed Untouched vs What Was Built](#2-what-stayed-untouched-vs-what-was-built)
3. [Architecture & Safety Guardrails](#3-architecture--safety-guardrails)
4. [Feature-by-Feature Guide (01-22, A01-A15, V1-V8)](#4-feature-by-feature-guide)
5. [First-Run Guide & Role-Based Setup](#5-first-run-guide--role-based-setup)
6. [Review-Only Connection Patches & Rollback Plan](#6-review-only-connection-patches--rollback-plan)
7. [Next Concrete Action](#7-next-concrete-action)

---

## 1. Plain-English Status Summary

We built an isolated, default-OFF accessible extension inside `extension-accessible-care/` supporting two-way communication and daily coordination for older adults with vision, hearing, speech, deafblind, or movement disabilities alongside caregivers and scoped caretakers.

- **Verified Existing Work (Original `web/`, `backend/`, `firestore.rules`):** `21` backend tests, `17` web unit tests, `11` web Playwright/Axe checks, and `8` Firestore Emulator security-rule assertions all pass without touching any original file.
- **Newly Built & Verified in Isolation (`extension-accessible-care/`):** `6` WCAG 2.2 AA accessible screens, opt-in feature flags (`OFF` by default), FastAPI extension router (`5` pytest suites including concurrency races & real AES-256-GCM backup/restore), Playwright tests across `320px–1440px` and `200%` zoom (`0` Axe violations), and interactive accessibility simulators.
- **Blocked External Work (`Android`):** No Android repository (`android/`), Kotlin code, `google-services.json`, or `adb` exists on disk or in Git history. Android-to-Web live sync and locked-screen/hardware phone tests (`V1`, `09` sensors, native BLE button) are kept cleanly **BLOCKED / PROVISIONAL** inside `android_provisional/`.
- **Integration Status (`INTEGRATION PENDING`):** Core production connection patches are generated as review-only diffs in `proposed_patches/` and intentionally NOT applied.

---

## 2. What Stayed Untouched vs What Was Built

- **Stayed 100% Untouched:** `web/`, `backend/`, `ElderCare/`, `firestore.rules`, `render.yaml`, `main.py`, all `.env*` secrets, Render production deployments, and Service Worker scopes (`/firebase-messaging-sw.js`, `/mockServiceWorker.js`).
- **Built in `extension-accessible-care/`:** React 19 + Vite extension sandbox, accessibility/tactile/Bluetooth adapters, Python FastAPI contract + `AES-256-GCM + HKDF-SHA256` crypto module, Firestore Emulator rules test suite, provisional Kotlin/Compose interfaces, and review-only patches.

---

## 3. Architecture & Safety Guardrails

1. **Identity Isolation:** Synthetic Family A (`Sharma Home`) and Family B (`Deshmukh Household`) are strictly isolated. Sign-out and session switches clear cached screens, drafts, and temporary extension overrides immediately. No account linking by email fallback.
2. **Scoped Caretaker Least Privilege:** Caretakers see only assigned tasks and handover controls. Full medical cards, medicines, stock ledgers, and private wellness notes return `403 Forbidden`.
3. **One Stock Effect Guarantee:** Medicine confirmations key on a canonical `(medicineId, localDate, slot, scheduleVersion, timeZone)` occurrence plus `operationId`, ensuring concurrent two-device taps deduct stock only once (`-1`) and skipped doses never deduct stock.
4. **Honest Emergency & Offline Semantics:** Delivery, Seen, I Am Coming, Reported Arrival, and Missed Arrival stay distinct. Missed arrival reopens follow-up without erasing earlier responders. Offline mode preserves local alarms and direct user-initiated `tel:112` / prefilled `sms:` fallback without false server confirmation.

---

## 4. Feature-by-Feature Guide

### My Day & Daily Safety Check-In (`03`, `07`, `A07`, `V4`)
- **Problem & Users:** Older adults need a calm view showing who is accountable now without burying emergency help or confusing missed check-ins with active medical emergencies.
- **Website & Android (Provisional):** Web renders `MyDayScreen.tsx` with elder name, `Current Action Now`, `Next Up`, `Latest Family Response`, a distinct `Ask Family for Everyday Help` button, an always-visible red `URGENT SOS EMERGENCY` button, and discrete `I Am Okay` / `I Need Help` check-in controls plus A07 two-elders speaker binding. Android uses equivalent provisional Compose cards.
- **Failure & Privacy:** Cross-family requests return `403`; uncertain dual-voice speech alerts the household without altering medical records. Status: **Implemented & Verified in Isolation (Web) / Provisional (Android)**.

### Family Today, Care Circle Invites & Scoped Handovers (`02`, `04`, `17`, `V7`)
- **Problem & Users:** Families need safe task handovers where the owner never disappears mid-transfer, expiring invite codes only work once, and external caretakers see only authorized work.
- **Steps & Recovery:** Owners offer a handover (`expectedVersion` checked; stale edits return `409 Conflict` and reload latest owner); recipients accept or decline. Concurrent redemption of `SHARMA-JOIN-2026` yields `201 Created` once and `409 Conflict` for the second device. Status: **Web <-> FastAPI Verified in Isolation; Android Sync Blocked (Missing Source)**.

### Picture & Text Communication Board & Accessibility Practice (`A01–A06`, `A09`, `13`, `V6`)
- **Problem & Users:** Non-speaking, blind, deaf, deafblind, or tremor-affected elders need separate receive and send channels tested safely with a trusted family member.
- **Capabilities:** 8 tiles (`Water`, `Food`, `Toilet`, `Pain` + body location, `Change position`, `Feeling cold`, `Family`, `Emergency`), Yes/No/Other, favourite phrases, verbatim typed messages, ordinary request correction, direct SOS tile, EN/HI/MR localisation, Web Speech error fallbacks (`mic_denied`, `unsupported_language`, `recognizer_unavailable`, `noisy_room`, `two_speakers`), F8/F9 Single-Switch Scanner with `900ms` repeat lock, and co-designed vibration cadences (`1 short = recorded`, `2 short = accepted`, `1 long = unconfirmed`, failure staccato). Status: **Implemented & Axe/E2E Verified in Isolation**.

### Response Details, Maps & Places (`08`, `09`, `10`, `11`, `V1–V3`)
- **Problem & Users:** Caregivers need truthful live response status without falsely treating an opened alert as someone arriving, and emergency flows must keep working if Places quotas or GPS fail.
- **Steps & Recovery:** Distinguishes `Seen`, `Acknowledge`, `I Am Coming`, `Reported Arrival`, and `Missed Arrival` (reopens follow-up preserving earlier responders); rejects late writes after resolution (`409`); searches Hospitals, Clinics, and Pharmacies with `Denied GPS`, `Quota 429`, and `Disabled API` fallbacks. Status: **Implemented & Verified in Isolation; Native Locked-Screen Doze & Fall Sensors Blocked (`V1`/`09` missing Android)**.

### Medicines, Stock, Vitals, Medical Card, Devices, Safety, Scam & AES-256 Backup (`05`, `06`, `14`, `15`, `18`, `A08`, `A10–A15`, `V5`, `V8`)
- **Medicines & Stock (`05`, `06`):** Atomic single stock deduction verified under 2-thread concurrency (`12 -> 11`), refill ledger, low-stock threshold alerts.
- **Vitals & Diary (`14`, `15`, `A15`):** Segregates `[SIMULATED]` rows out of real clinical summaries; keeps private elder notes out of caretaker/general feeds.
- **Medical Card & Passport (`18`, `A12`, `V5`):** Instant consent revocation (`403` after revoke), no public medical QR code.
- **Devices, Home Safety, OCR, Scam (`A08`, `A10`, `A11`, `A13`, `A14`):** Bluetooth button emulator (`pair/unpair/disconnect/2500ms cooldown`), non-camera room signals with pause & stale->unknown handling, OCR draft human-review screen (hospital sync marked Unavailable), redacted Scam check (strips OTP/PIN/URLs, never reads SMS inbox).
- **Separate AES-256-GCM Backup (`V8`):** Original app uses Fernet + SHA-256 hash chaining (`V8 Unconfirmed`). Extension implements real `AES-256-GCM + HKDF-SHA256` with key rotation (`ext-k1 -> ext-k2`), ciphertext tamper rejection (`403`), cross-family denial (`403`), and isolated verification restore (`5/5 pytest`, plus WebCrypto browser probe).

---

## 5. First-Run Guide & Role-Based Setup

- **For Older Adults:** Open the extension sandbox (`http://localhost:5179`), click **Activate Accessible Care Tools**, choose your language (`English / हिन्दी / मराठी`), open **Accessibility & Practice** with a family caregiver to test pulse signals or single-switch scanning, and save your profile.
- **For Family Caregivers:** Test **Family Today** handovers, invite-code race checks, **Care Records & Devices** medicine stock/refills, medical card consent toggles, and **AES-256 Backup** tamper probes using Synthetic Family A & B.
- **For Scoped Caretakers:** Switch the signed-in selector to `Suresh Verma (Caretaker)` to verify assignment-only visibility and automatic denial on medical cards and clinical vitals.

---

## 6. Review-Only Connection Patches & Rollback Plan

Apply nothing blindly. Review diffs in `extension-accessible-care/proposed_patches/`:
1. `01-backend-mount-extension-router.patch` (`backend/app/main.py`, flag `APP_ENABLE_ACCESSIBLE_EXTENSION=false`).
2. `02-web-opt-in-route.patch` (`web/src/App.tsx`, flag `VITE_ENABLE_ACCESSIBLE_EXTENSION=false`).
3. `03-firestore-rules-scoped-caretaker-and-invites.patch` (`firestore.rules` + companion composite index planning).

**Rollback:** Delete `extension-accessible-care/` (zero core changes were made).

---

## 7. Next Concrete Action

Supply the Android Kotlin project (`android/` with `google-services.json`) targeting Firebase project `caresetu-77376`, authorize and apply the review-only patches in `proposed_patches/` on a feature branch, and execute physical Samsung Galaxy A35 + secondary device verification (`V1` locked-screen SOS, `09` fall sensor vs phone drop, TalkBack navigation, and `A08` hardware Bluetooth switch tests).
