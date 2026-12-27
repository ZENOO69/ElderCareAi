import type { AppLanguage, TactileEvent, TactileSignalMeaning } from '@ext/contracts/domain';
import { LANGUAGE_LOCALE } from '@ext/i18n/translations';

export const TACTILE_PATTERNS: Record<
  TactileSignalMeaning,
  { patternMs: number[]; label: string; description: string }
> = {
  service_recorded: {
    patternMs: [180],
    label: '1 short pulse (180 ms)',
    description: 'Service recorded the request on the server.',
  },
  caregiver_accepted: {
    patternMs: [180, 120, 180],
    label: '2 short pulses (180-120-180 ms)',
    description: 'An authorised family caregiver accepted the request.',
  },
  help_unconfirmed: {
    patternMs: [650],
    label: '1 long pulse (650 ms)',
    description: 'Help is still unconfirmed — waiting for a person to respond.',
  },
  dispatch_failed: {
    patternMs: [120, 80, 120, 80, 420],
    label: 'Distinct urgent staccato failure cadence (120-80-120-80-420 ms)',
    description: 'Service did NOT acknowledge the request — use text/call fallback.',
  },
};

export function triggerPracticedVibration(
  meaning: TactileSignalMeaning,
  occurredAtIso: string,
): { event: TactileEvent; nativeVibrateSupported: boolean } {
  const spec = TACTILE_PATTERNS[meaning];
  let nativeVibrateSupported = false;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const activation = (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } })
      .userActivation;
    if (!activation || activation.hasBeenActive) {
      try {
        nativeVibrateSupported = Boolean(navigator.vibrate(spec.patternMs));
      } catch {
        nativeVibrateSupported = false;
      }
    }
  }

  return {
    nativeVibrateSupported,
    event: {
      id: `tac-${Date.now()}`,
      meaning,
      patternMs: spec.patternMs,
      patternLabel: spec.label,
      occurredAtIso,
    },
  };
}

export interface SpeechOutputResult {
  spoken: boolean;
  fallbackText: string;
  reason?: 'unsupported' | 'voice_missing';
}

export function speakSafeText(
  text: string,
  language: AppLanguage,
  permissionGranted: boolean,
): SpeechOutputResult {
  if (!permissionGranted) {
    return {
      spoken: false,
      fallbackText: text,
      reason: 'unsupported',
    };
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      spoken: false,
      fallbackText: text,
      reason: 'unsupported',
    };
  }
  try {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const targetLocale = LANGUAGE_LOCALE[language].toLowerCase();
    const matchingVoice = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith(targetLocale) ||
        v.lang.toLowerCase().startsWith(language),
    );
    synth.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = LANGUAGE_LOCALE[language];
    if (matchingVoice) {
      utt.voice = matchingVoice;
    }
    synth.speak(utt);
    return {
      spoken: true,
      fallbackText: text,
      reason: matchingVoice ? undefined : 'voice_missing',
    };
  } catch {
    return {
      spoken: false,
      fallbackText: text,
      reason: 'unsupported',
    };
  }
}

export type SttErrorReason =
  | 'mic_denied'
  | 'unsupported_language'
  | 'recognizer_unavailable'
  | 'noisy_ambiguous'
  | 'two_speakers_detected';

export function mapSpeechErrorToPlainEnglish(reason: SttErrorReason): string {
  switch (reason) {
    case 'mic_denied':
      return 'Microphone permission was denied. Type your message below or tap a communication tile instead.';
    case 'unsupported_language':
      return 'Speech recognition voice pack for the selected language is unavailable. Your language selection is preserved with text/keyboard fallback.';
    case 'recognizer_unavailable':
      return 'Speech recognizer service is offline or unavailable on this browser. Keyboard and picture board remain active.';
    case 'noisy_ambiguous':
      return 'Background room noise made words unclear. Review and correct the draft transcript before sending.';
    case 'two_speakers_detected':
      return 'Two voices heard near the microphone — please select which elder is speaking or use Push-to-Talk.';
  }
}
