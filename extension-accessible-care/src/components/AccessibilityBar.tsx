import {
  Activity,
  Contrast,
  Eye,
  HeartHandshake,
  MessageSquareHeart,
  Power,
  ShieldAlert,
  Sliders,
  Users,
  Wifi,
  WifiOff,
  ZoomIn,
} from 'lucide-react';
import type { AppLanguage, FamilyMemberProfile, FamilyRecord } from '@ext/contracts/domain';
import type { ExtensionFeatureFlags } from '@ext/flags/featureFlags';
import { EXT_TRANSLATIONS } from '@ext/i18n/translations';

export type ExtTab =
  | 'my_day'
  | 'family_today'
  | 'comms_board'
  | 'accessibility'
  | 'response_details'
  | 'records_devices';

interface AccessibilityBarProps {
  flags: ExtensionFeatureFlags;
  activeTab: ExtTab;
  onTabChange: (tab: ExtTab) => void;
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  offline: boolean;
  onToggleOffline: () => void;
  families: FamilyRecord[];
  activeFamilyId: string;
  members: FamilyMemberProfile[];
  activeActorId: string;
  onSwitchSession: (familyId: string, actorId: string) => void;
  onSignOutClearCache: () => void;
  onEnableExtension: () => void;
  onDisableExtension: () => void;
  scanEnabled: boolean;
  onStepScan: () => void;
  onActivateScan: () => void;
  bannerNotice: string | null;
}

export function AccessibilityBar(props: AccessibilityBarProps) {
  const {
    flags,
    activeTab,
    onTabChange,
    language,
    onLanguageChange,
    highContrast,
    onToggleHighContrast,
    largeText,
    onToggleLargeText,
    reducedMotion,
    onToggleReducedMotion,
    offline,
    onToggleOffline,
    families,
    activeFamilyId,
    members,
    activeActorId,
    onSwitchSession,
    onSignOutClearCache,
    onEnableExtension,
    onDisableExtension,
    scanEnabled,
    onStepScan,
    onActivateScan,
    bannerNotice,
  } = props;

  const t = EXT_TRANSLATIONS[language];

  const tabs: Array<{ id: ExtTab; label: string; icon: typeof Eye }> = [
    { id: 'my_day', label: t.nav.myDay, icon: Eye },
    { id: 'family_today', label: t.nav.familyToday, icon: Users },
    { id: 'comms_board', label: t.nav.commsBoard, icon: MessageSquareHeart },
    { id: 'accessibility', label: t.nav.accessibility, icon: Sliders },
    { id: 'response_details', label: t.nav.responseDetails, icon: ShieldAlert },
    { id: 'records_devices', label: t.nav.recordsDevices, icon: Activity },
  ];

  return (
    <header className="border-b-2 border-[var(--ext-border)] bg-[var(--ext-surface)] px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <HeartHandshake className="h-6 w-6 text-[var(--ext-brand-teal)]" aria-hidden="true" />
              <span className="text-xl font-extrabold tracking-tight text-[var(--ext-text-navy)]">
                {t.brandTitle}
              </span>
              <span className="rounded-full border border-[var(--ext-border-strong)] bg-[var(--ext-surface-muted)] px-3 py-0.5 text-xs font-bold text-[var(--ext-text-navy)]">
                {t.extensionBadge}
              </span>
            </div>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              Sandbox Project ID: <code>caresetu-77376</code> · IST (Asia/Kolkata) · Original app untouched
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['en', 'hi', 'mr'] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={language === code}
                onClick={() => onLanguageChange(code)}
                className={`ext-touch-target rounded-lg border-2 px-3 py-2 text-sm font-bold cursor-pointer ${
                  language === code
                    ? 'border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] text-white'
                    : 'border-[var(--ext-border-strong)] bg-[var(--ext-surface)] text-[var(--ext-text-navy)]'
                }`}
              >
                {code === 'en' ? 'English' : code === 'hi' ? 'हिन्दी' : 'मराठी'}
              </button>
            ))}

            {flags.extensionEnabled ? (
              <button
                type="button"
                onClick={onDisableExtension}
                className="ext-touch-target inline-flex items-center gap-2 rounded-lg border-2 border-[var(--ext-emergency-red)] bg-white px-3.5 py-2 text-sm font-bold text-[var(--ext-emergency-red)] cursor-pointer hover:bg-red-50"
              >
                <Power className="h-4 w-4" aria-hidden="true" />
                <span>{t.returnToFamiliarBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onEnableExtension}
                className="ext-touch-target inline-flex items-center gap-2 rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-sm font-bold text-white cursor-pointer hover:bg-[var(--ext-brand-teal-hover)]"
              >
                <Power className="h-4 w-4" aria-hidden="true" />
                <span>{t.enableOptInBtn}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="ext-family-select" className="text-sm font-bold">
              Synthetic Family:
            </label>
            <select
              id="ext-family-select"
              value={activeFamilyId}
              onChange={(e) => {
                const nextFam = e.target.value;
                const firstActor = members.find((m) => m.familyId === nextFam && m.active);
                if (firstActor) onSwitchSession(nextFam, firstActor.memberId);
              }}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold text-[var(--ext-text-navy)]"
            >
              {families.map((fam) => (
                <option key={fam.familyId} value={fam.familyId}>
                  {fam.familyName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="ext-actor-select" className="text-sm font-bold">
              Signed-in Account:
            </label>
            <select
              id="ext-actor-select"
              value={activeActorId}
              onChange={(e) => onSwitchSession(activeFamilyId, e.target.value)}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold text-[var(--ext-text-navy)]"
            >
              {members
                .filter((m) => m.familyId === activeFamilyId && m.active)
                .map((m) => (
                  <option key={m.memberId} value={m.memberId}>
                    {m.name} ({m.role})
                  </option>
                ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onSignOutClearCache}
            className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
          >
            Sign Out &amp; Clear Cache
          </button>

          <button
            type="button"
            aria-pressed={highContrast}
            onClick={onToggleHighContrast}
            className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
          >
            <Contrast className="h-4 w-4" aria-hidden="true" />
            <span>{highContrast ? 'Contrast: High' : 'Contrast: Standard'}</span>
          </button>

          <button
            type="button"
            aria-pressed={largeText}
            onClick={onToggleLargeText}
            className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
            <span>{largeText ? 'Text: Extra Large' : 'Text: Readable'}</span>
          </button>

          <button
            type="button"
            aria-pressed={reducedMotion}
            onClick={onToggleReducedMotion}
            className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
          >
            {reducedMotion ? 'Motion: Reduced' : 'Motion: Calm'}
          </button>

          <button
            type="button"
            aria-pressed={offline}
            onClick={onToggleOffline}
            className={`ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-2 text-sm font-bold cursor-pointer ${
              offline
                ? 'border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] text-[var(--ext-warning-amber)]'
                : 'border-[var(--ext-border-strong)] bg-white text-[var(--ext-text-navy)]'
            }`}
          >
            {offline ? <WifiOff className="h-4 w-4" aria-hidden="true" /> : <Wifi className="h-4 w-4" aria-hidden="true" />}
            <span>{offline ? 'Network: OFFLINE' : 'Network: Online'}</span>
          </button>
        </div>

        {scanEnabled && flags.extensionEnabled && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[var(--ext-emergency-red)] bg-[var(--ext-warning-soft)] p-3">
            <span className="text-sm font-bold text-[var(--ext-text-navy)]">
              Single-Switch Scanner Active (Keys: F8 = Next item, F9 = Activate item)
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onStepScan}
                className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-4 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
              >
                Switch Step (Next)
              </button>
              <button
                type="button"
                onClick={onActivateScan}
                className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-sm font-bold text-white cursor-pointer"
              >
                Switch Select (Activate)
              </button>
            </div>
          </div>
        )}

        {flags.extensionEnabled && (
          <nav aria-label="Extension Screens" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={selected ? 'page' : undefined}
                  onClick={() => onTabChange(tab.id)}
                  className={`ext-touch-target flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-bold cursor-pointer ${
                    selected
                      ? 'border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] text-white'
                      : 'border-[var(--ext-border-strong)] bg-white text-[var(--ext-text-navy)] hover:bg-[var(--ext-surface-muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {bannerNotice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-soft)] px-4 py-3 text-sm font-bold text-[var(--ext-text-navy)]"
          >
            {bannerNotice}
          </div>
        )}
      </div>
    </header>
  );
}
