# PROVISIONAL Android Integration Notice (Missing Source)

**Status:** BLOCKED / PROVISIONAL (`android/` source repository not present on disk or in Git history).

## Discovery Record
- Inspected `CareSetuai/` root, `git log --all`, and `C:\Users\Prajwalit\AndroidStudioProjects\`: zero `.kt`, `.kts`, `build.gradle*`, `AndroidManifest.xml`, or `google-services.json` files found; `adb` binary is `MISSING`.
- Expected stack once supplied: Kotlin, Jetpack Compose, MVVM, Hilt, Firebase Auth, Cloud Firestore (`asia-south1`), FCM, Google Maps & Places, Android sensors (Accelerometer, Gyroscope), Bluetooth (`BLUETOOTH_CONNECT` / `BLUETOOTH_SCAN`), Fused Location GPS, `TextToSpeech`, `SpeechRecognizer`, `VibratorManager`, and TalkBack semantics.

## Pre-Conditions Before Binding Android <-> Web Live Records
1. Confirm Android `google-services.json` resolves to **Firebase Project ID `caresetu-77376`** and identical Auth tenant. **If it differs, stop and keep live integration BLOCKED — never link accounts by email or merge UIDs.**
2. Configure Kotlin Retrofit base URL to verified Render/local FastAPI origin (`https://eldercareai-backend.onrender.com`) with Firebase ID Token (`Bearer <jwt>`) verified by backend `get_verified_actor`.
3. Verify two-phone real-device hardware behaviors that a browser cannot prove:
   - **V1 Background SOS:** foreground, locked screen, Android Doze background, notification permission denied.
   - **09 Fall Protection:** native accelerometer/gyroscope foreground service keeping the **10-second spoken safe/help/no-response timer** intact while classifying phone drops separately from falls.
   - **A08 Bluetooth Bedside / Walking-Stick Button:** physical BLE GATT triggers over paired phone vs cellular panic hardware.
