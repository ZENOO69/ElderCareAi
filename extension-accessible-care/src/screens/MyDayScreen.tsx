import { CheckCircle2, Clock, HandHeart, ShieldAlert, ShieldCheck, Siren, UserCheck } from 'lucide-react';
import type {
  AppLanguage,
  ExtEmergencyIncident,
  ExtTask,
  FamilyMemberProfile,
  HelpRequestRecord,
  SafetyCheckIn,
} from '@ext/contracts/domain';
import { EXT_TRANSLATIONS } from '@ext/i18n/translations';
import { useSwitchScanItem } from '@ext/components/useSwitchScanner';

interface MyDayScreenProps {
  language: AppLanguage;
  elder: FamilyMemberProfile;
  roomElders: FamilyMemberProfile[];
  onSelectElderSpeaker: (elderId: string) => void;
  tasks: ExtTask[];
  checkIns: SafetyCheckIn[];
  incidents: ExtEmergencyIncident[];
  helpRequests: HelpRequestRecord[];
  offline: boolean;
  twoEldersUncertaintyAlert: string | null;
  onSimulateTwoSpeakers: () => void;
  onConfirmOkay: (checkInId: string) => void;
  onNeedHelpCheckIn: (checkInId: string) => void;
  onCompleteElderTask: (task: ExtTask) => void;
  onEverydayHelp: () => void;
  onTriggerSos: () => void;
}

export function MyDayScreen(props: MyDayScreenProps) {
  const {
    language,
    elder,
    roomElders,
    onSelectElderSpeaker,
    tasks,
    checkIns,
    incidents,
    helpRequests,
    offline,
    twoEldersUncertaintyAlert,
    onSimulateTwoSpeakers,
    onConfirmOkay,
    onNeedHelpCheckIn,
    onCompleteElderTask,
    onEverydayHelp,
    onTriggerSos,
  } = props;

  const t = EXT_TRANSLATIONS[language];
  const openTasks = tasks.filter((item) => item.status === 'open');
  const currentTask = openTasks[0] ?? null;
  const nextTask = openTasks[1] ?? null;
  const elderCheckIn = checkIns.find((c) => c.elderId === elder.memberId) ?? checkIns[0] ?? null;
  const latestIncident = incidents[0] ?? null;
  const latestHelp = helpRequests.find((h) => h.elderId === elder.memberId) ?? null;

  const scanHelpHighlighted = useSwitchScanItem('myday-help', t.myDay.everydayHelpBtn, onEverydayHelp);
  const scanSosHighlighted = useSwitchScanItem('myday-sos', t.myDay.emergencySosBtn, onTriggerSos);

  return (
    <section aria-labelledby="ext-myday-heading" className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[var(--ext-brand-teal)]">
              {t.myDay.heading} · Asia/Kolkata (IST)
            </p>
            <h1 id="ext-myday-heading" className="mt-1 text-2xl font-extrabold text-[var(--ext-text-navy)] sm:text-3xl">
              {elder.name}
            </h1>
            <p className="mt-1 text-sm font-semibold text-[var(--ext-text-secondary)]">
              Fall Protection State: Android Sensor Monitor (Provisional / Browser Simulated Mode) · Explicit Check-In Active
            </p>
          </div>
          {offline && (
            <span className="rounded-lg border-2 border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] px-3 py-1.5 text-sm font-bold text-[var(--ext-warning-amber)]">
              {t.common.offline}
            </span>
          )}
        </div>

        {roomElders.length > 1 && (
          <div className="mt-4 rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--ext-text-navy)]">
                A07 · Two Elders in One Room — Active Speaker Binding
              </span>
              <button
                type="button"
                onClick={onSimulateTwoSpeakers}
                className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer"
              >
                Simulate Uncertain Two-Voice Input
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {roomElders.map((candidate) => (
                <button
                  key={candidate.memberId}
                  type="button"
                  aria-pressed={candidate.memberId === elder.memberId}
                  onClick={() => onSelectElderSpeaker(candidate.memberId)}
                  className={`ext-touch-target inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-bold cursor-pointer ${
                    candidate.memberId === elder.memberId
                      ? 'border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] text-white'
                      : 'border-[var(--ext-border-strong)] bg-white text-[var(--ext-text-navy)]'
                  }`}
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{candidate.name}</span>
                </button>
              ))}
            </div>
            {twoEldersUncertaintyAlert && (
              <p role="alert" className="text-sm font-bold text-[var(--ext-warning-amber)]">
                {twoEldersUncertaintyAlert}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={onEverydayHelp}
          className={`ext-touch-target flex items-center justify-center gap-3 rounded-2xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-5 py-4 text-lg font-extrabold text-white cursor-pointer hover:bg-[var(--ext-brand-teal-hover)] ${
            scanHelpHighlighted ? 'ext-switch-active' : ''
          }`}
        >
          <HandHeart className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{t.myDay.everydayHelpBtn}</span>
        </button>

        <button
          type="button"
          onClick={onTriggerSos}
          className={`ext-urgent-target flex items-center justify-center gap-3 rounded-2xl border-2 border-[var(--ext-emergency-red)] bg-[var(--ext-emergency-red)] px-5 py-4 text-lg font-extrabold text-white cursor-pointer hover:bg-[var(--ext-emergency-red-hover)] ${
            scanSosHighlighted ? 'ext-switch-active' : ''
          }`}
        >
          <Siren className="h-7 w-7 shrink-0" aria-hidden="true" />
          <span>{t.myDay.emergencySosBtn}</span>
        </button>
      </div>

      <div className="rounded-2xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-surface)] p-5 space-y-3">
        <h2 className="text-base font-extrabold uppercase tracking-wide text-[var(--ext-brand-teal)]">
          {t.myDay.currentAction}
        </h2>
        {currentTask ? (
          <div className="space-y-3">
            <p className="text-2xl font-extrabold text-[var(--ext-text-navy)]">{currentTask.title}</p>
            <p className="text-base text-[var(--ext-text-secondary)]">{currentTask.description}</p>
            <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[var(--ext-text-navy)]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" aria-hidden="true" />
                Due {currentTask.dueAtIso.slice(11, 16)} IST
              </span>
              <span>With: {currentTask.ownerName}</span>
              <span>
                Sync: {currentTask.syncState === 'pending_offline' ? 'Pending offline confirmation' : 'Confirmed'}
              </span>
            </div>
            {currentTask.ownerId === elder.memberId && (
              <button
                type="button"
                onClick={() => onCompleteElderTask(currentTask)}
                className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-5 py-2.5 text-base font-bold text-white cursor-pointer"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>Mark Action Done</span>
              </button>
            )}
          </div>
        ) : (
          <p className="text-base font-semibold text-[var(--ext-text-secondary)]">{t.myDay.noOpenTasks}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--ext-text-secondary)]">
            {t.myDay.nextAction}
          </h2>
          {nextTask ? (
            <>
              <p className="text-lg font-bold text-[var(--ext-text-navy)]">{nextTask.title}</p>
              <p className="text-sm text-[var(--ext-text-secondary)]">
                {nextTask.dueAtIso.slice(11, 16)} IST · With {nextTask.ownerName}
              </p>
            </>
          ) : (
            <p className="text-sm text-[var(--ext-text-secondary)]">No later action queued today.</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--ext-text-secondary)]">
            {t.myDay.familyResponse}
          </h2>
          {latestIncident ? (
            <div className="space-y-1 text-sm">
              <p className="font-bold text-[var(--ext-emergency-red)]">
                Emergency Status: {latestIncident.status} ({latestIncident.isSimulated ? 'PRACTICE' : 'LIVE'})
              </p>
              <p className="text-[var(--ext-text-navy)]">
                {latestIncident.timeline[latestIncident.timeline.length - 1]?.text}
              </p>
            </div>
          ) : latestHelp ? (
            <div className="space-y-1 text-sm">
              <p className="font-bold text-[var(--ext-brand-teal)]">
                Everyday Request ({latestHelp.status}): {latestHelp.correctedMessage ?? latestHelp.message}
              </p>
              <p className="text-[var(--ext-text-secondary)]">Recipient: {latestHelp.recipientName}</p>
            </div>
          ) : (
            <p className="text-sm text-[var(--ext-text-secondary)]">All family channels calm and connected.</p>
          )}
        </div>
      </div>

      {elderCheckIn && (
        <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
              Daily Safety Check-In ({elderCheckIn.localDate} · IST)
            </h2>
            <span className="rounded-lg bg-[var(--ext-surface-muted)] px-3 py-1 text-xs font-bold uppercase text-[var(--ext-text-navy)]">
              Status: {elderCheckIn.status}
            </span>
          </div>
          <p className="text-sm text-[var(--ext-text-secondary)]">
            A missed check-in prompts a gentle welfare check without calling emergency authorities unless help is explicitly needed.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onConfirmOkay(elderCheckIn.checkInId)}
              className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-5 py-3 text-base font-bold text-white cursor-pointer"
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span>I Am Okay</span>
            </button>
            <button
              type="button"
              onClick={() => onNeedHelpCheckIn(elderCheckIn.checkInId)}
              className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-emergency-red)] bg-white px-5 py-3 text-base font-bold text-[var(--ext-emergency-red)] cursor-pointer"
            >
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <span>I Need Help</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
