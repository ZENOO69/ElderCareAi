import * as React from 'react';
import {
  Activity,
  BatteryCharging,
  Bluetooth,
  BluetoothOff,
  CheckCircle2,
  FileWarning,
  HeartPulse,
  Lock,
  Pill,
  ShieldCheck,
  ShieldOff,
  Upload,
} from 'lucide-react';
import type {
  BluetoothAssistDevice,
  CommunicationPassport,
  DoseOccurrence,
  EmergencyMedicalCard,
  FamilyMemberProfile,
  HomeSafetySignal,
  MedicineItem,
  OcrPrescriptionDraft,
  ScamAnalysisResult,
  StockLedgerEntry,
  VitalReading,
  WellnessDiaryNote,
} from '@ext/contracts/domain';
import type { AssistDevicePressResult } from '@ext/adapters/deviceBridgeAdapter';

interface CareRecordsDevicesScreenProps {
  actor: FamilyMemberProfile;
  medicines: MedicineItem[];
  occurrences: DoseOccurrence[];
  stockLedger: StockLedgerEntry[];
  vitals: VitalReading[];
  clinicalVitals: VitalReading[];
  diaryNotes: WellnessDiaryNote[];
  medicalCard: EmergencyMedicalCard | null;
  passport: CommunicationPassport | null;
  safetySignals: HomeSafetySignal[];
  bluetoothDevices: BluetoothAssistDevice[];
  ocrDrafts: OcrPrescriptionDraft[];
  onConfirmDose: (occurrenceId: string, outcome: 'taken' | 'skipped', expectedVersion: number, opId: string) => void;
  onSimulateDoubleDoseTap: (occurrenceId: string, expectedVersion: number) => void;
  onRefillMedicine: (medicineId: string, units: number, note: string) => void;
  onToggleMedicalConsent: (elderId: string, share: boolean) => void;
  onRevokePassport: (elderId: string) => void;
  onReviewOcrDraft: (draftId: string, decision: 'approved' | 'rejected') => void;
  onDeviceAction: (deviceId: string, action: 'pair' | 'unpair' | 'disconnect' | 'connect' | 'deny_perm' | 'grant_perm' | 'press_help' | 'press_dup') => AssistDevicePressResult;
  onAnalyzeScam: (text: string) => ScamAnalysisResult;
}

type SubTab = 'medicines' | 'vitals_card' | 'ocr_passport' | 'devices_safety' | 'backup_test';

export function CareRecordsDevicesScreen(props: CareRecordsDevicesScreenProps) {
  const {
    actor,
    medicines,
    occurrences,
    stockLedger,
    vitals,
    clinicalVitals,
    diaryNotes,
    medicalCard,
    passport,
    safetySignals,
    bluetoothDevices,
    ocrDrafts,
    onConfirmDose,
    onSimulateDoubleDoseTap,
    onRefillMedicine,
    onToggleMedicalConsent,
    onRevokePassport,
    onReviewOcrDraft,
    onDeviceAction,
    onAnalyzeScam,
  } = props;

  const [subTab, setSubTab] = React.useState<SubTab>('medicines');
  const [refillUnits, setRefillUnits] = React.useState<Record<string, number>>({});
  const [scamInput, setScamInput] = React.useState(
    'URGENT KYC BLOCKED! Share OTP 482910 or pay Rs 500 via http://bit.ly/fake-bank immediately.',
  );
  const [scamResult, setScamResult] = React.useState<ScamAnalysisResult | null>(null);
  const [deviceFeedback, setDeviceFeedback] = React.useState<string | null>(null);
  const [pausedSensors, setPausedSensors] = React.useState<Record<string, boolean>>({});
  const [backupBundlePreview, setBackupBundlePreview] = React.useState<{
    keyId: string;
    sha256: string;
    cipherHex: string;
    tamperBlocked?: string;
    restoredVerified?: boolean;
  } | null>(null);

  const runBrowserAesBackupTest = async () => {
    const subtle = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto.subtle : undefined;
    const rawJson = JSON.stringify({
      familyId: actor.familyId,
      exportedBy: actor.memberId,
      medicinesCount: medicines.length,
      occurrencesCount: occurrences.length,
    });
    const encoded = new TextEncoder().encode(rawJson);

    if (!subtle) {
      setBackupBundlePreview({
        keyId: 'ext-browser-fallback-v1',
        sha256: 'WebCrypto SubtleCrypto unavailable — run Python backend pytest AES-256-GCM suite',
        cipherHex: 'Unavailable in headless non-secure context',
      });
      return;
    }

    const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const encrypted = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded));
    const decrypted = await subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
    const roundTripOk = new TextDecoder().decode(decrypted) === rawJson;

    const hashBytes = new Uint8Array(await subtle.digest('SHA-256', encoded));
    const sha256 = Array.from(hashBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    const cipherHex = Array.from(encrypted.slice(0, 12)).map((b) => b.toString(16).padStart(2, '0')).join('');

    const tampered = new Uint8Array(encrypted);
    tampered[0] = tampered[0] ^ 0xff;
    let tamperMsg = 'Tamper error not raised';
    try {
      await subtle.decrypt({ name: 'AES-GCM', iv }, key, tampered);
    } catch {
      tamperMsg = 'GCM authentication tag rejected modified ciphertext as expected.';
    }

    setBackupBundlePreview({
      keyId: 'webcrypto-aes256-gcm-k1',
      sha256,
      cipherHex,
      tamperBlocked: tamperMsg,
      restoredVerified: roundTripOk,
    });
  };

  const takenCount = occurrences.filter((o) => o.status === 'taken').length;
  const isCaretaker = actor.role === 'caretaker';

  return (
    <section aria-labelledby="ext-records-heading" className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 id="ext-records-heading" className="text-2xl font-extrabold text-[var(--ext-text-navy)]">
              Care Records, Medicines &amp; Devices
            </h1>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              Scoped by consent and role ({actor.name} · {actor.role}). Simulated values are isolated in the Test Area.
            </p>
          </div>
          <span className="rounded-lg border border-[var(--ext-border-strong)] bg-[var(--ext-surface-muted)] px-3 py-1.5 text-xs font-bold">
            Hospital Integration: UNAVAILABLE (Manual Upload Only)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5" role="tablist" aria-label="Records sections">
          {(
            [
              ['medicines', 'Medicines & Stock'],
              ['vitals_card', 'Vitals, Diary & Medical Card'],
              ['ocr_passport', 'Passport & OCR Drafts'],
              ['devices_safety', 'Devices, Home Safety & Scam'],
              ['backup_test', 'AES-256 Backup & Test Area'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              className={`ext-touch-target rounded-xl border-2 px-3 py-2 text-xs font-bold cursor-pointer ${
                subTab === id
                  ? 'border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] text-white'
                  : 'border-[var(--ext-border-strong)] bg-white text-[var(--ext-text-navy)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isCaretaker && (subTab === 'medicines' || subTab === 'vitals_card') ? (
        <div role="alert" className="rounded-2xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-soft)] p-5 text-sm font-bold text-[var(--ext-text-navy)]">
          <Lock className="mr-2 inline h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
          Access Restricted: A Caretaker assignment provides zero permission to read medicines, vitals, private diary notes, or the emergency medical card.
        </div>
      ) : null}

      {subTab === 'medicines' && !isCaretaker && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
                <Pill className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
                <span>05 &amp; 06 · Medicines, Canonical Occurrences &amp; Single-Effect Stock</span>
              </h2>
              <span className="rounded-lg bg-[var(--ext-surface-muted)] px-3 py-1 text-sm font-bold">
                Adherence Today: {takenCount} / {occurrences.length || 0} confirmed (Unrecorded = unknown)
              </span>
            </div>

            <ul className="space-y-3">
              {medicines.map((med) => {
                const occ = occurrences.find((o) => o.medicineId === med.medicineId);
                const lowStock = med.stockUnits <= med.lowStockThreshold;
                return (
                  <li key={med.medicineId} className="rounded-xl border-2 border-[var(--ext-border)] p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-lg font-extrabold text-[var(--ext-text-navy)]">{med.name}</p>
                        <p className="text-sm text-[var(--ext-text-secondary)]">
                          {med.doseLabel} · Slot: {med.slot} · Version v{med.scheduleVersion}
                        </p>
                      </div>
                      <span
                        className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                          lowStock
                            ? 'bg-[var(--ext-warning-soft)] text-[var(--ext-warning-amber)] border border-[var(--ext-warning-amber)]'
                            : 'bg-[var(--ext-success-soft)] text-[var(--ext-success-green)]'
                        }`}
                      >
                        Stock: {med.stockUnits} {med.unitLabel} {lowStock ? '(LOW STOCK)' : ''}
                      </span>
                    </div>

                    {occ && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase text-[var(--ext-text-secondary)]">
                          Occurrence {occ.occurrenceId}: <strong>{occ.status}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => onConfirmDose(occ.occurrenceId, 'taken', occ.scheduleVersion, `op-taken-${Date.now()}`)}
                          className="ext-touch-target rounded-lg border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Confirm Taken (-1 Stock Once)
                        </button>
                        <button
                          type="button"
                          onClick={() => onConfirmDose(occ.occurrenceId, 'skipped', occ.scheduleVersion, `op-skip-${Date.now()}`)}
                          className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          Mark Skipped (0 Stock Change)
                        </button>
                        <button
                          type="button"
                          onClick={() => onSimulateDoubleDoseTap(occ.occurrenceId, occ.scheduleVersion)}
                          className="ext-touch-target rounded-lg border border-[var(--ext-brand-teal)] bg-[var(--ext-brand-soft)] px-3 py-1.5 text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer"
                        >
                          Test Concurrent 2-Device Confirm
                        </button>
                      </div>
                    )}

                    {actor.role === 'caregiver' && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--ext-border)] pt-2">
                        <label htmlFor={`refill-${med.medicineId}`} className="text-xs font-bold">
                          Refill units:
                        </label>
                        <input
                          id={`refill-${med.medicineId}`}
                          type="number"
                          min={1}
                          value={refillUnits[med.medicineId] ?? 10}
                          onChange={(e) =>
                            setRefillUnits((p) => ({ ...p, [med.medicineId]: Number(e.target.value) || 10 }))
                          }
                          className="ext-touch-target w-24 rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => onRefillMedicine(med.medicineId, refillUnits[med.medicineId] ?? 10, 'Verified pharmacy refill')}
                          className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ext-brand-teal)] cursor-pointer"
                        >
                          Log Refill
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {stockLedger.length > 0 && (
              <div className="border-t border-[var(--ext-border)] pt-3">
                <h3 className="text-sm font-extrabold">Stock &amp; Refill Ledger</h3>
                <ul className="mt-1.5 space-y-1 text-xs">
                  {stockLedger.slice(0, 5).map((entry) => (
                    <li key={entry.entryId}>
                      {entry.reason}: {entry.delta > 0 ? `+${entry.delta}` : entry.delta} ({entry.note})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'vitals_card' && !isCaretaker && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
              <HeartPulse className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
              <span>14 &amp; A15 · Vitals Accessible Table (Simulated Readings Excluded From Real Summary)</span>
            </h2>
            <p className="text-xs font-bold text-[var(--ext-text-secondary)]">
              Real / Consented Readings in Clinical Summary: <strong>{clinicalVitals.length}</strong> · Total Sandbox Rows:{' '}
              <strong>{vitals.length}</strong>
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface-muted)]">
                    <th className="p-2.5">Source / Label</th>
                    <th className="p-2.5">Origin</th>
                    <th className="p-2.5">BP (mmHg)</th>
                    <th className="p-2.5">HR (bpm)</th>
                    <th className="p-2.5">SpO2 (%)</th>
                    <th className="p-2.5">Clinical Inclusion</th>
                  </tr>
                </thead>
                <tbody>
                  {vitals.map((v) => (
                    <tr key={v.readingId} className="border-b border-[var(--ext-border)]">
                      <td className="p-2.5 font-semibold">{v.deviceLabel}</td>
                      <td className="p-2.5 uppercase text-xs font-bold">{v.origin}</td>
                      <td className="p-2.5 font-mono">{v.bpSystolic}/{v.bpDiastolic}</td>
                      <td className="p-2.5 font-mono">{v.heartRateBpm}</td>
                      <td className="p-2.5 font-mono">{v.spo2Percent}%</td>
                      <td className="p-2.5 font-bold">
                        {v.origin === 'simulated' ? (
                          <span className="text-[var(--ext-warning-amber)]">SIMULATED (Excluded)</span>
                        ) : (
                          <span className="text-[var(--ext-success-green)]">Consented</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
              <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
                18 &amp; V5 · Emergency Medical Card
              </h2>
              {medicalCard ? (
                <div className="space-y-2 text-sm">
                  <p><strong>Name:</strong> {medicalCard.fullName}</p>
                  <p><strong>Blood Group:</strong> {medicalCard.bloodGroup ?? 'Unknown (unrecorded)'}</p>
                  <p><strong>Allergies:</strong> {medicalCard.allergies ?? 'Unknown (unrecorded)'}</p>
                  <p><strong>Conditions:</strong> {medicalCard.conditions ?? 'Unknown (unrecorded)'}</p>
                  <p><strong>Responder Sharing:</strong> {medicalCard.shareWithResponders ? 'Consented' : 'Revoked'}</p>
                  {actor.role === 'caregiver' && (
                    <button
                      type="button"
                      onClick={() => onToggleMedicalConsent(medicalCard.elderId, !medicalCard.shareWithResponders)}
                      className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-emergency-red)] bg-white px-4 py-2 text-xs font-bold text-[var(--ext-emergency-red)] cursor-pointer"
                    >
                      <ShieldOff className="h-4 w-4" aria-hidden="true" />
                      <span>Revoke / Toggle Responder Sharing</span>
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-sm font-semibold text-[var(--ext-warning-amber)]">
                  Medical card unavailable for current role or consent was revoked (V5).
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
              <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
                15 · Wellness Diary (Private Notes Excluded From General Feed)
              </h2>
              <ul className="space-y-2 text-sm">
                {diaryNotes.map((n) => (
                  <li key={n.entryId} className="rounded-xl border border-[var(--ext-border)] p-3">
                    <p className="font-bold">
                      {n.authorName} · {n.mood} ({n.sharedWithFamily ? 'Shared with consented family' : 'Private to Elder'})
                    </p>
                    <p>{n.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {subTab === 'ocr_passport' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
            <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
              A12 · Communication Passport (Minimum Disclosure · No Public QR)
            </h2>
            {passport && !passport.revoked ? (
              <div className="space-y-2 text-sm">
                <p><strong>Preferred Language:</strong> {passport.preferredLanguage}</p>
                <p><strong>How to Approach:</strong> {passport.howToApproach}</p>
                <p><strong>Yes Signal:</strong> {passport.yesSignal}</p>
                <p><strong>No Signal:</strong> {passport.noSignal}</p>
                <p><strong>Interpreter:</strong> {passport.interpreterName}</p>
                <p><strong>Tech-Failure Fallback:</strong> {passport.fallbackPlanIfTechFails}</p>
                {actor.role === 'caregiver' && (
                  <button
                    type="button"
                    onClick={() => onRevokePassport(passport.elderId)}
                    className="ext-touch-target rounded-lg border-2 border-[var(--ext-emergency-red)] bg-white px-4 py-2 text-xs font-bold text-[var(--ext-emergency-red)] cursor-pointer"
                  >
                    Revoke Passport Access
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm font-semibold text-[var(--ext-text-secondary)]">
                Communication passport sharing revoked or unconfigured.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
              <Upload className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
              <span>A11 · Prescription OCR Drafts (Human Review Required)</span>
            </h2>
            <p className="text-xs text-[var(--ext-text-secondary)]">
              OCR drafts NEVER modify doses automatically. Hospital sync remains unavailable without a verified provider contract.
            </p>
            {ocrDrafts.length === 0 ? (
              <p className="text-sm text-[var(--ext-text-secondary)]">Only caregivers can review uploaded prescription drafts.</p>
            ) : (
              <ul className="space-y-2">
                {ocrDrafts.map((d) => (
                  <li key={d.draftId} className="rounded-xl border border-[var(--ext-border)] p-3 text-sm space-y-2">
                    <p className="font-bold">{d.medicineName} — Confidence: {d.confidencePercent}%</p>
                    <p className="text-xs text-[var(--ext-warning-amber)]">
                      Uncertain: {d.uncertainFields.join(', ')} · {d.duplicateWarning}
                    </p>
                    <p className="text-xs font-bold">Status: {d.reviewStatus}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onReviewOcrDraft(d.draftId, 'approved')}
                        className="ext-touch-target rounded-lg border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Approve Human Review
                      </button>
                      <button
                        type="button"
                        onClick={() => onReviewOcrDraft(d.draftId, 'rejected')}
                        className="ext-touch-target rounded-lg border-2 border-[var(--ext-emergency-red)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ext-emergency-red)] cursor-pointer"
                      >
                        Reject Draft
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {subTab === 'devices_safety' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
                <Bluetooth className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
                <span>A08 · Assistive Bluetooth Button &amp; Walking-Stick Emulator</span>
              </h2>
              {deviceFeedback && (
                <p role="status" className="rounded-lg bg-[var(--ext-warning-soft)] p-3 text-xs font-bold text-[var(--ext-text-navy)]">
                  {deviceFeedback}
                </p>
              )}
              <ul className="space-y-3">
                {bluetoothDevices.map((dev) => (
                  <li key={dev.deviceId} className="rounded-xl border border-[var(--ext-border)] p-3.5 text-sm space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{dev.label}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold">
                        <BatteryCharging className="h-4 w-4" aria-hidden="true" /> {dev.batteryPercent}% ·{' '}
                        {dev.connected ? (
                          <Bluetooth className="h-4 w-4 text-[var(--ext-brand-teal)]" aria-hidden="true" />
                        ) : (
                          <BluetoothOff className="h-4 w-4 text-[var(--ext-emergency-red)]" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ext-text-secondary)]">
                      Paired: {dev.pairedElderId ?? 'Unpaired'} · Permission: {dev.permissionState} ·{' '}
                      {dev.hasIndependentCellular ? 'Independent Cellular' : 'Paired BT only (No independent cellular modem)'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDeviceFeedback(onDeviceAction(dev.deviceId, 'press_help').reason)}
                        className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Test Press
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeviceFeedback(onDeviceAction(dev.deviceId, dev.connected ? 'disconnect' : 'connect').reason)}
                        className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        {dev.connected ? 'Simulate Disconnect' : 'Reconnect'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeviceFeedback(onDeviceAction(dev.deviceId, dev.pairedElderId ? 'unpair' : 'pair').reason)}
                        className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        {dev.pairedElderId ? 'Unpair' : 'Pair'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
                <Activity className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
                <span>A10 &amp; A13 · Non-Camera Home Safety &amp; Workload Check</span>
              </h2>
              <p className="text-xs text-[var(--ext-text-secondary)]">
                Room sensors cannot identify an individual and never diagnose dementia, neglect, or caregiver burnout. Stale sensors display Unknown.
              </p>
              <ul className="space-y-2">
                {safetySignals.map((sig) => {
                  const isPaused = Boolean(pausedSensors[sig.signalId]);
                  return (
                    <li key={sig.signalId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ext-border)] p-3 text-xs">
                      <span>
                        <strong>{sig.roomLabel}</strong> ({sig.hoursWindow}) · Status:{' '}
                        <strong>{isPaused ? 'PAUSED BY FAMILY' : sig.status}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setPausedSensors((p) => ({ ...p, [sig.signalId]: !isPaused }))}
                        className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-3 py-1 font-bold cursor-pointer"
                      >
                        {isPaused ? 'Resume' : 'Pause Check'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
              <FileWarning className="h-5 w-5 text-[var(--ext-warning-amber)]" aria-hidden="true" />
              <span>A14 · Opt-In Redacted Scam Check (Never Reads SMS Inbox)</span>
            </h2>
            <textarea
              aria-label="Paste suspicious text with private PINs removed"
              rows={2}
              value={scamInput}
              onChange={(e) => setScamInput(e.target.value)}
              className="w-full rounded-xl border-2 border-[var(--ext-border-strong)] bg-white p-3 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScamResult(onAnalyzeScam(scamInput))}
                className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-sm font-bold text-white cursor-pointer"
              >
                Analyse Redacted Message
              </button>
            </div>
            {scamResult && (
              <div role="status" className="rounded-xl border border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] p-3.5 text-sm space-y-1">
                <p><strong>Redacted Preview:</strong> {scamResult.redactedPreview}</p>
                <p><strong>Flags:</strong> {scamResult.flags.join(' ')}</p>
                <p className="text-xs font-semibold">{scamResult.advisory}</p>
                <a
                  href={`tel:${scamResult.trustedPersonPhone}`}
                  className="ext-touch-target mt-1 inline-flex items-center rounded-lg border-2 border-[var(--ext-brand-teal)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ext-brand-teal)]"
                >
                  Call Saved Trusted Person ({scamResult.trustedPersonName})
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'backup_test' && (
        <div className="rounded-2xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-surface)] p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <ShieldCheck className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>V8 · Separated Test Area: AES-256-GCM Backup &amp; Isolated Restore Probe</span>
          </h2>
          <p className="text-sm text-[var(--ext-text-secondary)]">
            Note: The original website uses Fernet + SHA-256 record chaining, so V8 separated AES-256-GCM backup remained unconfirmed until this extension. Run a local AES-256-GCM export, integrity check, and tamper rejection probe below.
          </p>
          <button
            type="button"
            onClick={() => void runBrowserAesBackupTest()}
            className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Run AES-256-GCM Export &amp; Tamper Restore Test</span>
          </button>

          {backupBundlePreview && (
            <div className="rounded-xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface-muted)] p-4 text-xs font-mono space-y-1">
              <p>Key ID: {backupBundlePreview.keyId}</p>
              <p>SHA-256: {backupBundlePreview.sha256}</p>
              <p>Ciphertext prefix: {backupBundlePreview.cipherHex}</p>
              <p>Isolated Restore Verified: {String(backupBundlePreview.restoredVerified ?? false)}</p>
              <p>Tamper Rejection: {backupBundlePreview.tamperBlocked}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
