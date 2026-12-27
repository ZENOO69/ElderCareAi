import * as React from 'react';
import { CheckCircle2, Eye, Hand, Sliders, Sparkles, Vibrate } from 'lucide-react';
import type {
  AccessibilityProfile,
  AppLanguage,
  FamilyMemberProfile,
  ReceiveChannel,
  SendChannel,
  TactileSignalMeaning,
} from '@ext/contracts/domain';
import { EXT_TRANSLATIONS } from '@ext/i18n/translations';
import { TACTILE_PATTERNS, triggerPracticedVibration, speakSafeText } from '@ext/adapters/voiceTtsAdapter';

interface AccessibilityPracticeScreenProps {
  language: AppLanguage;
  elder: FamilyMemberProfile;
  profile: AccessibilityProfile;
  onSaveProfile: (updated: AccessibilityProfile) => void;
  onDisableExtensionAndReturn: () => void;
}

const RECEIVE_OPTIONS: Array<{ id: ReceiveChannel; label: string; help: string }> = [
  { id: 'visual_large', label: 'A01 / A02 · Large Print & High-Contrast Visual Cards', help: '20px+ text and visual banners' },
  { id: 'screen_reader', label: 'A01 · Screen Reader & Audio Scanning Order', help: 'Programmatic ARIA live regions and clear headings' },
  { id: 'spoken_tts', label: 'A01 · Spoken Navigation (Private Info Consent Guarded)', help: 'Reads aloud only after permission' },
  { id: 'tactile_cadence', label: 'A02 / A04 · Co-Designed Vibration Cadences', help: 'Agreed short/long pulse feedback (never arbitrary text)' },
  { id: 'braille_ready', label: 'A04 · Braille Display / Clean Focus Text Stream', help: 'Concise linear focusable lines without icons blocking Braille' },
];

const SEND_OPTIONS: Array<{ id: SendChannel; label: string; help: string }> = [
  { id: 'large_touch', label: 'Large 48px+ Separated Touch Targets', help: 'Spaced controls with repeat lock' },
  { id: 'picture_board', label: 'A03 · Picture & Text Communication Board', help: 'Water, Food, Toilet, Pain, Family, Emergency' },
  { id: 'switch_scan', label: 'A05 · External Single-Switch Scanner + Cooldown', help: 'Adjustable scan speed, zero blink trigger' },
  { id: 'voice_stt', label: 'Spoken Request with Transcript Review', help: 'Keyboard & picture fallback preserved' },
  { id: 'keyboard_only', label: 'Full Keyboard Navigation (Tab / Enter / F8 / F9)', help: 'Visible 3px focus ring everywhere' },
  { id: 'bluetooth_button', label: 'A08 · Paired Bedside / Walking-Stick Button', help: 'Requires phone link nearby (no cellular in button)' },
];

export function AccessibilityPracticeScreen(props: AccessibilityPracticeScreenProps) {
  const { language, elder, profile, onSaveProfile, onDisableExtensionAndReturn } = props;
  const t = EXT_TRANSLATIONS[language];

  const [draft, setDraft] = React.useState<AccessibilityProfile>(profile);
  const [onboardingStep, setOnboardingStep] = React.useState(1);
  const [partnerName, setPartnerName] = React.useState(profile.practicedWithName || 'Prajwalit Sharma');
  const [lastVibrationFeedback, setLastVibrationFeedback] = React.useState<string | null>(null);
  const [tactileQuizTarget, setTactileQuizTarget] = React.useState<TactileSignalMeaning>('caregiver_accepted');
  const [tactileQuizMessage, setTactileQuizMessage] = React.useState<string | null>(null);

  const toggleReceive = (ch: ReceiveChannel) => {
    setDraft((prev) => ({
      ...prev,
      receiveChannels: prev.receiveChannels.includes(ch)
        ? prev.receiveChannels.filter((c) => c !== ch)
        : [...prev.receiveChannels, ch],
    }));
  };

  const toggleSend = (ch: SendChannel) => {
    setDraft((prev) => ({
      ...prev,
      sendChannels: prev.sendChannels.includes(ch)
        ? prev.sendChannels.filter((c) => c !== ch)
        : [...prev.sendChannels, ch],
    }));
  };

  const playCadence = (meaning: TactileSignalMeaning) => {
    const res = triggerPracticedVibration(meaning, '2026-12-27T10:20:00+05:30');
    setTactileQuizTarget(meaning);
    setLastVibrationFeedback(
      `${res.event.patternLabel} → ${TACTILE_PATTERNS[meaning].description} (Hardware navigator.vibrate ${res.nativeVibrateSupported ? 'triggered' : 'simulated on desktop browser'})`,
    );
  };

  const verifyElderAnswer = (guess: TactileSignalMeaning) => {
    if (guess === tactileQuizTarget) {
      setDraft((prev) => ({ ...prev, tactileDistinctionTested: true }));
      setTactileQuizMessage('Confirmed: Elder reliably distinguished this signal pattern with practice partner.');
    } else {
      setTactileQuizMessage('Mismatch noticed — adjust pulse duration or choose picture/Braille backup instead of vibration.');
    }
  };

  return (
    <section aria-labelledby="ext-practice-heading" className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 id="ext-practice-heading" className="text-2xl font-extrabold text-[var(--ext-text-navy)]">
              {t.practice.heading}
            </h1>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              Tailor receive &amp; send preferences separately for <strong>{elder.name}</strong> (supports combined Deafblind, tremor, or low-vision needs).
            </p>
          </div>
          <button
            type="button"
            onClick={onDisableExtensionAndReturn}
            className="ext-touch-target rounded-xl border-2 border-[var(--ext-border-strong)] bg-white px-4 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
          >
            Easy Return to Familiar Controls
          </button>
        </div>

        <div className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[var(--ext-text-navy)]">
              A06 · Voice-Guided One-Question Onboarding ({onboardingStep} / 5)
            </h2>
            <button
              type="button"
              onClick={() => speakSafeText(
                onboardingStep === 1
                  ? 'Question 1: How would you like CareSetu to share updates with you?'
                  : onboardingStep === 2
                    ? 'Question 2: How would you like to send requests when you need help?'
                    : onboardingStep === 3
                      ? 'Question 3: Practice asking for water and recognising a caregiver reply.'
                      : onboardingStep === 4
                        ? 'Question 4: Practice cancelling a routine request safely.'
                        : 'Question 5: Confirm your trusted backup human plan.',
                language,
                true,
              )}
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Read Question Aloud</span>
            </button>
          </div>

          <p className="text-base font-bold text-[var(--ext-text-navy)]">
            {onboardingStep === 1 && 'Step 1: Which way is easiest for you to see, hear, or feel messages?'}
            {onboardingStep === 2 && 'Step 2: Which way is most comfortable for your hands, voice, or switch?'}
            {onboardingStep === 3 && 'Step 3: Try sending one practice request and feeling the confirmation pulse below.'}
            {onboardingStep === 4 && 'Step 4: Practice correcting or cancelling a routine request without triggering SOS.'}
            {onboardingStep === 5 && `Step 5: Human check-in backup confirmed with trusted partner ${partnerName}.`}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={onboardingStep <= 1}
              onClick={() => setOnboardingStep((s) => Math.max(1, s - 1))}
              className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-4 py-2 text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              Previous Step
            </button>
            <button
              type="button"
              onClick={() => setOnboardingStep((s) => (s >= 5 ? 1 : s + 1))}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-sm font-bold text-white cursor-pointer"
            >
              {onboardingStep >= 5 ? 'Restart Guided Tour' : 'Next Question'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <Eye className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>{t.practice.receiveTitle}</span>
          </h2>
          <div className="space-y-2">
            {RECEIVE_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[var(--ext-border)] p-3"
              >
                <input
                  type="checkbox"
                  checked={draft.receiveChannels.includes(opt.id)}
                  onChange={() => toggleReceive(opt.id)}
                  className="mt-1 h-5 w-5 accent-[var(--ext-brand-teal)]"
                />
                <span>
                  <span className="block text-sm font-bold text-[var(--ext-text-navy)]">{opt.label}</span>
                  <span className="block text-xs text-[var(--ext-text-secondary)]">{opt.help}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <Hand className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>{t.practice.sendTitle}</span>
          </h2>
          <div className="space-y-2">
            {SEND_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[var(--ext-border)] p-3"
              >
                <input
                  type="checkbox"
                  checked={draft.sendChannels.includes(opt.id)}
                  onChange={() => toggleSend(opt.id)}
                  className="mt-1 h-5 w-5 accent-[var(--ext-brand-teal)]"
                />
                <span>
                  <span className="block text-sm font-bold text-[var(--ext-text-navy)]">{opt.label}</span>
                  <span className="block text-xs text-[var(--ext-text-secondary)]">{opt.help}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <Vibrate className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>A04 / A09 · Deafblind Tactile Cadence Practice</span>
          </h2>
          <p className="text-xs text-[var(--ext-text-secondary)]">
            Play agreed pulses and verify whether {elder.name} can distinguish meanings reliably. Vibration alone cannot convey arbitrary text.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(Object.keys(TACTILE_PATTERNS) as TactileSignalMeaning[]).map((meaning) => (
              <button
                key={meaning}
                type="button"
                onClick={() => playCadence(meaning)}
                className="ext-touch-target rounded-xl border-2 border-[var(--ext-border-strong)] bg-white p-3 text-left text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer hover:bg-[var(--ext-brand-soft)]"
              >
                <span className="block text-sm text-[var(--ext-brand-teal)]">{TACTILE_PATTERNS[meaning].label}</span>
                <span className="block text-[var(--ext-text-secondary)]">{TACTILE_PATTERNS[meaning].description}</span>
              </button>
            ))}
          </div>
          {lastVibrationFeedback && (
            <p role="status" className="rounded-lg bg-[var(--ext-surface-muted)] p-3 text-xs font-bold">
              {lastVibrationFeedback}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-bold">Elder identified signal as:</span>
            <button
              type="button"
              onClick={() => verifyElderAnswer(tactileQuizTarget)}
              className="ext-touch-target rounded-lg border border-[var(--ext-success-green)] bg-[var(--ext-success-soft)] px-3 py-1.5 text-xs font-bold text-[var(--ext-success-green)] cursor-pointer"
            >
              Correctly Distinguished
            </button>
            <button
              type="button"
              onClick={() => verifyElderAnswer('dispatch_failed')}
              className="ext-touch-target rounded-lg border border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] px-3 py-1.5 text-xs font-bold text-[var(--ext-warning-amber)] cursor-pointer"
            >
              Confused Signals (Use Alternative)
            </button>
          </div>
          {tactileQuizMessage && (
            <p role="status" className="text-xs font-bold text-[var(--ext-text-navy)]">
              {tactileQuizMessage}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <Sliders className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>A05 · Switch Speed, Repeat Guard &amp; Save Profile</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="scan-speed" className="block text-xs font-bold">
                Switch Scan Speed (ms)
              </label>
              <select
                id="scan-speed"
                value={draft.scanIntervalMs}
                onChange={(e) => setDraft((p) => ({ ...p, scanIntervalMs: Number(e.target.value) }))}
                className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
              >
                <option value={1200}>1200 ms (Faster)</option>
                <option value={1800}>1800 ms (Calm Default)</option>
                <option value={2800}>2800 ms (Gentle Extended)</option>
              </select>
            </div>
            <div>
              <label htmlFor="repeat-guard" className="block text-xs font-bold">
                Tremor Repeat Lock (ms)
              </label>
              <select
                id="repeat-guard"
                value={draft.repeatLockMs}
                onChange={(e) => setDraft((p) => ({ ...p, repeatLockMs: Number(e.target.value) }))}
                className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
              >
                <option value={500}>500 ms</option>
                <option value={900}>900 ms (Default Tremor Lock)</option>
                <option value={1500}>1500 ms (Heavy Lock)</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="temp-override" className="block text-xs font-bold">
              Temporary Change Note (e.g. Post-cataract recovery this week)
            </label>
            <input
              id="temp-override"
              value={draft.temporaryOverrideNote ?? ''}
              onChange={(e) => setDraft((p) => ({ ...p, temporaryOverrideNote: e.target.value }))}
              placeholder="Optional temporary accessibility adjustment..."
              className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="practice-partner" className="block text-xs font-bold">
              Trusted Person Practicing Together
            </label>
            <input
              id="practice-partner"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              onSaveProfile({
                ...draft,
                practicedWithName: partnerName.trim() || 'Prajwalit Sharma',
                practicedAtIso: '2026-12-27T10:30:00+05:30',
              })
            }
            className="ext-touch-target inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-5 py-3 text-base font-bold text-white cursor-pointer"
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>{t.practice.saveProfileBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
