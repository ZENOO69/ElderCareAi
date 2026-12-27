import * as React from 'react';
import {
  Activity,
  Bath,
  BedDouble,
  Check,
  Droplets,
  Edit3,
  Heart,
  HelpCircle,
  Mic,
  Siren,
  Snowflake,
  Users,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  CommunicationItem,
  FamilyMemberProfile,
  HelpRequestRecord,
  TactileEvent,
} from '@ext/contracts/domain';
import { EXT_TRANSLATIONS } from '@ext/i18n/translations';
import {
  mapSpeechErrorToPlainEnglish,
  speakSafeText,
  type SttErrorReason,
} from '@ext/adapters/voiceTtsAdapter';
import { useSwitchScanItem } from '@ext/components/useSwitchScanner';

interface CommunicationBoardScreenProps {
  language: AppLanguage;
  elder: FamilyMemberProfile;
  recipients: FamilyMemberProfile[];
  helpRequests: HelpRequestRecord[];
  latestTactileEvent: TactileEvent | null;
  onSendCommunicationTile: (item: CommunicationItem, recipientId: string, bodyLocation?: string) => void;
  onCorrectLastRequest: (requestId: string, newText: string) => void;
  onTriggerEmergencyDirect: () => void;
}

const BOARD_TILES: Array<{
  key: CommunicationItem['key'];
  title: string;
  spoken: string;
  urgency: 'routine' | 'urgent';
  icon: typeof Droplets;
}> = [
  { key: 'water', title: 'Water', spoken: 'I would like drinking water please.', urgency: 'routine', icon: Droplets },
  { key: 'food', title: 'Food', spoken: 'I am ready for food or tea please.', urgency: 'routine', icon: Utensils },
  { key: 'toilet', title: 'Toilet', spoken: 'Please assist me to the toilet.', urgency: 'routine', icon: Bath },
  { key: 'pain', title: 'Pain', spoken: 'I am experiencing pain or discomfort.', urgency: 'routine', icon: Activity },
  { key: 'change_position', title: 'Change position', spoken: 'Please help me change my sitting or sleeping position.', urgency: 'routine', icon: BedDouble },
  { key: 'feeling_cold', title: 'Feeling cold', spoken: 'I am feeling cold and need an extra blanket.', urgency: 'routine', icon: Snowflake },
  { key: 'family', title: 'Family', spoken: 'I want to talk to or see my family.', urgency: 'routine', icon: Users },
  { key: 'emergency', title: 'Emergency', spoken: 'URGENT EMERGENCY HELP NEEDED NOW.', urgency: 'urgent', icon: Siren },
];

function BoardTileButton({
  tile,
  onSelect,
}: {
  tile: (typeof BOARD_TILES)[number];
  onSelect: () => void;
}) {
  const Icon = tile.icon;
  const scanned = useSwitchScanItem(`tile-${tile.key}`, tile.title, onSelect);
  const isEmergency = tile.key === 'emergency';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border-2 p-4 text-center font-extrabold transition-colors cursor-pointer ${
        isEmergency
          ? 'border-[var(--ext-emergency-red)] bg-[var(--ext-emergency-red)] text-white hover:bg-[var(--ext-emergency-red-hover)]'
          : 'border-[var(--ext-border-strong)] bg-[var(--ext-surface)] text-[var(--ext-text-navy)] hover:bg-[var(--ext-brand-soft)]'
      } ${scanned ? 'ext-switch-active' : ''}`}
    >
      <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
      <span className="text-lg">{tile.title}</span>
    </button>
  );
}

export function CommunicationBoardScreen(props: CommunicationBoardScreenProps) {
  const {
    language,
    elder,
    recipients,
    helpRequests,
    latestTactileEvent,
    onSendCommunicationTile,
    onCorrectLastRequest,
    onTriggerEmergencyDirect,
  } = props;

  const t = EXT_TRANSLATIONS[language];
  const [recipientId, setRecipientId] = React.useState(recipients[0]?.memberId ?? '');
  const [painLocation, setPainLocation] = React.useState('Knee / Joints');
  const [customPhrase, setCustomPhrase] = React.useState('');
  const [favorites, setFavorites] = React.useState<string[]>([
    'Please adjust my pillow slightly.',
    'Turn down the fan speed.',
  ]);
  const [spokenPreview, setSpokenPreview] = React.useState<string>('Select a tile or type your own words.');
  const [correctionDraft, setCorrectionDraft] = React.useState('');
  const [sttStatus, setSttStatus] = React.useState<string | null>(null);
  const [ttsFallbackBanner, setTtsFallbackBanner] = React.useState<string | null>(null);

  const selectedRecipient = recipients.some((r) => r.memberId === recipientId)
    ? recipientId
    : recipients[0]?.memberId ?? '';

  const latestOrdinary = helpRequests.find((r) => r.elderId === elder.memberId && r.itemKey !== 'emergency');

  const handleTile = (tile: (typeof BOARD_TILES)[number]) => {
    if (tile.key === 'emergency') {
      setSpokenPreview('Emergency tile pressed -> Entering SOS Emergency workflow.');
      onTriggerEmergencyDirect();
      return;
    }
    const loc = tile.key === 'pain' ? painLocation : undefined;
    const message = loc ? `${tile.spoken} (Location: ${loc})` : tile.spoken;
    setSpokenPreview(message);
    speakSafeText(message, language, true);
    onSendCommunicationTile(
      {
        key: tile.key,
        label: tile.title,
        spokenPreview: message,
        bodyLocation: loc,
        urgency: tile.urgency,
      },
      selectedRecipient,
      loc,
    );
  };

  const handleQuickReply = (word: 'Yes' | 'No' | 'Other', customText?: string) => {
    const text = customText?.trim() || word;
    setSpokenPreview(`Quick reply kept intact: "${text}"`);
    onSendCommunicationTile(
      {
        key: 'favorite',
        label: word,
        spokenPreview: text,
        urgency: 'routine',
      },
      selectedRecipient,
    );
  };

  const handleSpeakPreview = () => {
    const res = speakSafeText(spokenPreview, language, true);
    if (res.reason) {
      setTtsFallbackBanner(
        res.reason === 'voice_missing'
          ? 'Browser voice pack for selected language is missing; visual text preview remains active and language setting is preserved.'
          : 'Speech output unavailable in this browser; visual text card remains active.',
      );
    } else {
      setTtsFallbackBanner(null);
    }
  };

  const simulateSttFailure = (reason: SttErrorReason) => {
    setSttStatus(mapSpeechErrorToPlainEnglish(reason));
  };

  return (
    <section aria-labelledby="ext-comms-heading" className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 id="ext-comms-heading" className="text-2xl font-extrabold text-[var(--ext-text-navy)]">
              {t.comms.heading}
            </h1>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              {t.comms.subtitle} Built for <strong>{elder.name}</strong> (A01–A03, A09).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="comms-recipient" className="text-sm font-bold">
              {t.comms.recipientLabel}:
            </label>
            <select
              id="comms-recipient"
              value={selectedRecipient}
              onChange={(e) => setRecipientId(e.target.value)}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
            >
              {recipients.map((r) => (
                <option key={r.memberId} value={r.memberId}>
                  {r.name} ({r.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase text-[var(--ext-text-secondary)]">
              Accessible Preview (Visual + Optional Speech)
            </p>
            <p className="mt-1 text-lg font-extrabold text-[var(--ext-text-navy)]" aria-live="polite">
              {spokenPreview}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSpeakPreview}
            className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-sm font-bold text-white cursor-pointer"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.comms.speakPreviewBtn}</span>
          </button>
        </div>

        {ttsFallbackBanner && (
          <p role="status" className="rounded-xl border border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] p-3 text-sm font-semibold text-[var(--ext-warning-amber)]">
            {ttsFallbackBanner}
          </p>
        )}

        {latestTactileEvent && (
          <div role="status" className="rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-soft)] p-3 text-sm">
            <strong>A09 Two-Way Tactile Cadence:</strong> {latestTactileEvent.patternLabel} → Meaning:{' '}
            <strong>{latestTactileEvent.meaning.replace('_', ' ')}</strong>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BOARD_TILES.map((tile) => (
          <BoardTileButton key={tile.key} tile={tile} onSelect={() => handleTile(tile)} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
            Yes / No / Other · Pain Location · Custom Phrases
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleQuickReply('Yes', 'Yes')}
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-5 py-2.5 text-base font-bold text-white cursor-pointer"
            >
              <Check className="h-5 w-5" aria-hidden="true" />
              <span>Yes</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickReply('No', 'No')}
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--ext-emergency-red)] bg-white px-5 py-2.5 text-base font-bold text-[var(--ext-emergency-red)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
              <span>No</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickReply('Other', 'Other — please check typed message')}
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--ext-border-strong)] bg-white px-5 py-2.5 text-base font-bold text-[var(--ext-text-navy)] cursor-pointer"
            >
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
              <span>Other</span>
            </button>
          </div>

          <div>
            <label htmlFor="pain-loc-select" className="block text-sm font-bold text-[var(--ext-text-navy)]">
              {t.comms.painLocationLabel}
            </label>
            <select
              id="pain-loc-select"
              value={painLocation}
              onChange={(e) => setPainLocation(e.target.value)}
              className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
            >
              <option value="Head / Dizziness">Head / Dizziness</option>
              <option value="Chest (Consider Emergency tile if severe)">Chest (Consider Emergency tile if severe)</option>
              <option value="Stomach">Stomach</option>
              <option value="Knee / Joints">Knee / Joints</option>
              <option value="Back / Shoulder">Back / Shoulder</option>
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customPhrase.trim()) return;
              const kept = customPhrase;
              setFavorites((prev) => [kept, ...prev.slice(0, 4)]);
              handleQuickReply('Other', kept);
              setCustomPhrase('');
            }}
            className="space-y-2"
          >
            <label htmlFor="comms-custom-msg" className="block text-sm font-bold text-[var(--ext-text-navy)]">
              Type your own exact message (kept verbatim) or save favourite phrase:
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="comms-custom-msg"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                placeholder="Type message exactly as you mean it..."
                className="ext-touch-target min-w-[200px] flex-1 rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
              />
              <button
                type="submit"
                className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-sm font-bold text-white cursor-pointer"
              >
                Send Own Words
              </button>
            </div>
          </form>

          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase text-[var(--ext-text-secondary)]">Personal Favourite Phrases</p>
            <div className="flex flex-wrap gap-2">
              {favorites.map((fav) => (
                <button
                  key={fav}
                  type="button"
                  onClick={() => handleQuickReply('Other', fav)}
                  className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border border-[var(--ext-border-strong)] bg-[var(--ext-surface-muted)] px-3 py-2 text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
                  <span>{fav}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
            {t.comms.correctLastBtn} &amp; V6 Voice Error Recovery
          </h2>

          {latestOrdinary ? (
            <div className="space-y-2 rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-3.5">
              <p className="text-sm font-bold text-[var(--ext-text-navy)]">
                Latest Ordinary Request: {latestOrdinary.correctedMessage ?? latestOrdinary.message}
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label="Correction text"
                  value={correctionDraft}
                  onChange={(e) => setCorrectionDraft(e.target.value)}
                  placeholder="Enter corrected request (e.g. Warm milk instead of water)"
                  className="ext-touch-target min-w-[180px] flex-1 rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!correctionDraft.trim()) return;
                    onCorrectLastRequest(latestOrdinary.requestId, correctionDraft);
                    setCorrectionDraft('');
                  }}
                  className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-3.5 py-2 text-sm font-bold text-white cursor-pointer"
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  <span>Apply Correction</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--ext-text-secondary)]">
              Send any ordinary tile first to test request correction. (Emergency tiles skip correction and open SOS directly.)
            </p>
          )}

          <div className="space-y-2 border-t border-[var(--ext-border)] pt-3">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--ext-text-navy)]">
              <Mic className="h-4 w-4 text-[var(--ext-brand-teal)]" aria-hidden="true" />
              <span>V6 Speech-to-Text Failure &amp; Fallback Verification Drills</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['mic_denied', 'Mic Denied'],
                  ['unsupported_language', 'Unsupported Voice Pack'],
                  ['recognizer_unavailable', 'Recognizer Unavailable'],
                  ['noisy_ambiguous', 'Noisy Room'],
                  ['two_speakers_detected', 'Two Speakers'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => simulateSttFailure(code)}
                  className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
            {sttStatus && (
              <p role="alert" className="rounded-lg border border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] p-3 text-sm font-semibold text-[var(--ext-warning-amber)]">
                {sttStatus}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
