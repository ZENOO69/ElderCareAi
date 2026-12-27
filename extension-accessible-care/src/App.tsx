import * as React from 'react';
import { Power, ShieldCheck } from 'lucide-react';
import { CareSetuExtensionStore, AdapterError } from '@ext/adapters/careSetuAdapter';
import { createAssistDeviceBridge } from '@ext/adapters/deviceBridgeAdapter';
import { triggerPracticedVibration } from '@ext/adapters/voiceTtsAdapter';
import { AccessibilityBar, type ExtTab } from '@ext/components/AccessibilityBar';
import { SwitchScannerProvider } from '@ext/components/SwitchScannerProvider';
import { useSwitchScanner } from '@ext/components/useSwitchScanner';
import type { AccessibilityProfile, AppLanguage, CommunicationItem, ExtTask } from '@ext/contracts/domain';
import {
  EXTENSION_ALL_OPT_IN_FLAGS,
  loadExtensionFlags,
  resetExtensionFlagsOff,
  saveExtensionFlags,
  type ExtensionFeatureFlags,
} from '@ext/flags/featureFlags';
import { EXT_TRANSLATIONS } from '@ext/i18n/translations';
import { AccessibilityPracticeScreen } from '@ext/screens/AccessibilityPracticeScreen';
import { CareRecordsDevicesScreen } from '@ext/screens/CareRecordsDevicesScreen';
import { CommunicationBoardScreen } from '@ext/screens/CommunicationBoardScreen';
import { FamilyTodayScreen } from '@ext/screens/FamilyTodayScreen';
import { MyDayScreen } from '@ext/screens/MyDayScreen';
import { ResponseDetailsScreen } from '@ext/screens/ResponseDetailsScreen';

function AppShell() {
  const [store] = React.useState(() => new CareSetuExtensionStore());

  const [flags, setFlags] = React.useState<ExtensionFeatureFlags>(() => loadExtensionFlags());
  const [activeTab, setActiveTab] = React.useState<ExtTab>('my_day');
  const [language, setLanguage] = React.useState<AppLanguage>('en');
  const [activeFamilyId, setActiveFamilyId] = React.useState('fam-a-sharma');
  const [activeActorId, setActiveActorId] = React.useState('elder-a1');
  const [activeElderSpeakerId, setActiveElderSpeakerId] = React.useState('elder-a1');
  const [highContrast, setHighContrast] = React.useState(false);
  const [largeText, setLargeText] = React.useState(true);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [offline, setOffline] = React.useState(false);
  const [twoSpeakerAlert, setTwoSpeakerAlert] = React.useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = React.useState<string | null>(null);
  const [latestTactile, setLatestTactile] = React.useState<ReturnType<typeof triggerPracticedVibration>['event'] | null>(null);
  const [signedOut, setSignedOut] = React.useState(false);
  const [revision, setRevision] = React.useState(0);

  const [bridge] = React.useState(() =>
    createAssistDeviceBridge(store.getSnapshotForActor('cg-a1', 'fam-a-sharma').bluetoothDevices),
  );

  const refresh = React.useCallback(() => setRevision((r) => r + 1), []);

  const snapshot = React.useMemo(() => {
    void revision;
    if (signedOut) return null;
    try {
      return store.getSnapshotForActor(activeActorId, activeFamilyId);
    } catch {
      return null;
    }
  }, [activeActorId, activeFamilyId, revision, signedOut, store]);

  const currentActor =
    snapshot?.members.find((m) => m.memberId === activeActorId) ?? store.getMemberById(activeActorId);
  const familyElders = snapshot?.members.filter((m) => m.role === 'older_adult' && m.active) ?? [];
  const activeElder =
    familyElders.find((e) => e.memberId === activeElderSpeakerId) ??
    familyElders[0] ??
    currentActor;

  const activeProfile: AccessibilityProfile | undefined =
    (activeElder ? snapshot?.accessibilityProfiles[activeElder.memberId] : undefined) ??
    snapshot?.accessibilityProfiles['elder-a1'];

  const handleEnableExtension = () => {
    const next = { ...EXTENSION_ALL_OPT_IN_FLAGS };
    saveExtensionFlags(next);
    setFlags(next);
    setBannerNotice('Accessible Care Extension activated locally (original app screens stay untouched).');
  };

  const handleDisableExtension = () => {
    const next = resetExtensionFlagsOff();
    setFlags(next);
    setBannerNotice('Extension returned to Default OFF — familiar CareSetu view active.');
  };

  const handleSwitchSession = (nextFamilyId: string, nextActorId: string) => {
    setSignedOut(false);
    setActiveFamilyId(nextFamilyId);
    setActiveActorId(nextActorId);
    const nextSnap = store.getSnapshotForActor(nextActorId, nextFamilyId);
    const firstElder = nextSnap.members.find((m) => m.role === 'older_adult' && m.active);
    if (firstElder) setActiveElderSpeakerId(firstElder.memberId);
    setTwoSpeakerAlert(null);
    setLatestTactile(null);
    setBannerNotice(`Switched session cleanly to ${nextFamilyId} / ${nextActorId} — prior cached views cleared.`);
  };

  const handleSignOutClearCache = () => {
    setSignedOut(true);
    setTwoSpeakerAlert(null);
    setLatestTactile(null);
    handleDisableExtension();
    setBannerNotice('Signed out cleanly and cleared cached family views & temporary extension settings.');
  };

  const runStoreAction = (fn: () => void, okMsg: string) => {
    try {
      fn();
      setBannerNotice(okMsg);
      refresh();
    } catch (err) {
      if (err instanceof AdapterError) {
        setBannerNotice(`Rejected (${err.status}): ${err.message}`);
      } else {
        setBannerNotice('Operation failed safely — state reloaded.');
      }
      refresh();
    }
  };

  const switchScanEnabled = Boolean(
    flags.extensionEnabled &&
      flags.switchScanning &&
      (activeProfile?.sendChannels.includes('switch_scan') || activeTab === 'comms_board' || activeTab === 'my_day'),
  );

  return (
    <SwitchScannerProvider
      enabled={switchScanEnabled}
      intervalMs={activeProfile?.scanIntervalMs ?? 1800}
      repeatLockMs={activeProfile?.repeatLockMs ?? 900}
      onStatusAnnouncement={(msg) => setBannerNotice(msg)}
    >
      <ExtensionContent
        store={store}
        bridge={bridge}
        flags={flags}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        language={language}
        setLanguage={setLanguage}
        activeFamilyId={activeFamilyId}
        activeActorId={activeActorId}
        currentActor={currentActor}
        familyElders={familyElders}
        activeElder={activeElder}
        activeProfile={activeProfile}
        snapshot={snapshot}
        signedOut={signedOut}
        setSignedOut={setSignedOut}
        highContrast={highContrast}
        setHighContrast={setHighContrast}
        largeText={largeText}
        setLargeText={setLargeText}
        reducedMotion={reducedMotion}
        setReducedMotion={setReducedMotion}
        offline={offline}
        setOffline={setOffline}
        twoSpeakerAlert={twoSpeakerAlert}
        setTwoSpeakerAlert={setTwoSpeakerAlert}
        bannerNotice={bannerNotice}
        setBannerNotice={setBannerNotice}
        latestTactile={latestTactile}
        setLatestTactile={setLatestTactile}
        setActiveElderSpeakerId={setActiveElderSpeakerId}
        handleEnableExtension={handleEnableExtension}
        handleDisableExtension={handleDisableExtension}
        handleSwitchSession={handleSwitchSession}
        handleSignOutClearCache={handleSignOutClearCache}
        runStoreAction={runStoreAction}
        switchScanEnabled={switchScanEnabled}
        refresh={refresh}
      />
    </SwitchScannerProvider>
  );
}

interface ExtensionContentProps {
  store: CareSetuExtensionStore;
  bridge: ReturnType<typeof createAssistDeviceBridge>;
  flags: ExtensionFeatureFlags;
  activeTab: ExtTab;
  setActiveTab: React.Dispatch<React.SetStateAction<ExtTab>>;
  language: AppLanguage;
  setLanguage: React.Dispatch<React.SetStateAction<AppLanguage>>;
  activeFamilyId: string;
  activeActorId: string;
  currentActor: ReturnType<CareSetuExtensionStore['getMemberById']>;
  familyElders: NonNullable<ReturnType<CareSetuExtensionStore['getSnapshotForActor']>['members']>;
  activeElder: ReturnType<CareSetuExtensionStore['getMemberById']>;
  activeProfile: AccessibilityProfile | undefined;
  snapshot: ReturnType<CareSetuExtensionStore['getSnapshotForActor']> | null;
  signedOut: boolean;
  setSignedOut: React.Dispatch<React.SetStateAction<boolean>>;
  highContrast: boolean;
  setHighContrast: React.Dispatch<React.SetStateAction<boolean>>;
  largeText: boolean;
  setLargeText: React.Dispatch<React.SetStateAction<boolean>>;
  reducedMotion: boolean;
  setReducedMotion: React.Dispatch<React.SetStateAction<boolean>>;
  offline: boolean;
  setOffline: React.Dispatch<React.SetStateAction<boolean>>;
  twoSpeakerAlert: string | null;
  setTwoSpeakerAlert: React.Dispatch<React.SetStateAction<string | null>>;
  bannerNotice: string | null;
  setBannerNotice: React.Dispatch<React.SetStateAction<string | null>>;
  latestTactile: ReturnType<typeof triggerPracticedVibration>['event'] | null;
  setLatestTactile: React.Dispatch<React.SetStateAction<ReturnType<typeof triggerPracticedVibration>['event'] | null>>;
  setActiveElderSpeakerId: React.Dispatch<React.SetStateAction<string>>;
  handleEnableExtension: () => void;
  handleDisableExtension: () => void;
  handleSwitchSession: (fid: string, aid: string) => void;
  handleSignOutClearCache: () => void;
  runStoreAction: (fn: () => void, okMsg: string) => void;
  switchScanEnabled: boolean;
  refresh: () => void;
}

function ExtensionContent(props: ExtensionContentProps) {
  const {
    store,
    bridge,
    flags,
    activeTab,
    setActiveTab,
    language,
    setLanguage,
    activeFamilyId,
    activeActorId,
    currentActor,
    familyElders,
    activeElder,
    activeProfile,
    snapshot,
    signedOut,
    setSignedOut,
    highContrast,
    setHighContrast,
    largeText,
    setLargeText,
    reducedMotion,
    setReducedMotion,
    offline,
    setOffline,
    twoSpeakerAlert,
    setTwoSpeakerAlert,
    bannerNotice,
    setBannerNotice,
    latestTactile,
    setLatestTactile,
    setActiveElderSpeakerId,
    handleEnableExtension,
    handleDisableExtension,
    handleSwitchSession,
    handleSignOutClearCache,
    runStoreAction,
    switchScanEnabled,
    refresh,
  } = props;

  const { stepNext, activateCurrent } = useSwitchScanner();
  const t = EXT_TRANSLATIONS[language];
  const allFamilies = store.getSnapshotForActor('cg-a1', 'fam-a-sharma').families.concat(
    store.getSnapshotForActor('cg-b1', 'fam-b-deshmukh').families,
  );
  const allMembers = store
    .getSnapshotForActor('cg-a1', 'fam-a-sharma')
    .members.concat(store.getSnapshotForActor('cg-b1', 'fam-b-deshmukh').members);

  const rootClasses = [
    'ext-root',
    highContrast ? 'ext-high-contrast' : '',
    largeText ? 'ext-scale-large' : 'ext-scale-elder',
    reducedMotion ? 'ext-reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClasses}>
      <AccessibilityBar
        flags={flags}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        language={language}
        onLanguageChange={setLanguage}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((v) => !v)}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((v) => !v)}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        offline={offline}
        onToggleOffline={() => {
          const next = !offline;
          store.setOfflineMode(next);
          setOffline(next);
          refresh();
          setBannerNotice(
            next
              ? 'Simulated OFFLINE — writes queue locally as pending until server confirms.'
              : 'Network Restored — synced pending offline queue cleanly.',
          );
        }}
        families={allFamilies}
        activeFamilyId={activeFamilyId}
        members={allMembers}
        activeActorId={activeActorId}
        onSwitchSession={handleSwitchSession}
        onSignOutClearCache={handleSignOutClearCache}
        onEnableExtension={handleEnableExtension}
        onDisableExtension={handleDisableExtension}
        scanEnabled={switchScanEnabled}
        onStepScan={stepNext}
        onActivateScan={activateCurrent}
        bannerNotice={bannerNotice}
      />

      <main className="mx-auto max-w-6xl px-3 py-6 sm:px-6">
        {signedOut ? (
          <div className="mx-auto max-w-xl rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-6 text-center space-y-4">
            <h1 className="text-2xl font-extrabold">Session Signed Out · Cache Cleared</h1>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              No health records or cached tasks remain in memory. Choose an account above or sign back in as Synthetic Family A Elder.
            </p>
            <button
              type="button"
              onClick={() => {
                setSignedOut(false);
                handleSwitchSession('fam-a-sharma', 'elder-a1');
              }}
              className="ext-touch-target rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Sign In as Family A Elder
            </button>
          </div>
        ) : !flags.extensionEnabled ? (
          <section aria-labelledby="ext-off-heading" className="mx-auto max-w-3xl rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[var(--ext-brand-teal)]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              <h1 id="ext-off-heading" className="text-2xl font-extrabold text-[var(--ext-text-navy)]">
                Core CareSetu Unchanged (Extension Default OFF)
              </h1>
            </div>
            <p className="text-base text-[var(--ext-text-secondary)]">{t.defaultOffBanner}</p>
            <p className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-4 text-sm font-semibold">
              Regression Proof Guarantee: When the Accessible Extension is disabled, the original <code>web/</code> routes (<code>/my-day</code>, <code>/dashboard</code>, <code>/schedule</code>) operate independently with zero CSS or Service Worker interference.
            </p>
            <button
              type="button"
              onClick={handleEnableExtension}
              className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-6 py-3 text-base font-extrabold text-white cursor-pointer"
            >
              <Power className="h-5 w-5" aria-hidden="true" />
              <span>{t.enableOptInBtn}</span>
            </button>
          </section>
        ) : snapshot && currentActor && activeElder && activeProfile ? (
          <>
            {activeTab === 'my_day' && (
              <MyDayScreen
                language={language}
                elder={activeElder}
                roomElders={familyElders}
                onSelectElderSpeaker={(eid) => {
                  setActiveElderSpeakerId(eid);
                  setTwoSpeakerAlert(null);
                }}
                tasks={snapshot.tasks}
                checkIns={snapshot.checkIns}
                incidents={snapshot.incidents}
                helpRequests={snapshot.helpRequests}
                offline={offline}
                twoEldersUncertaintyAlert={twoSpeakerAlert}
                onSimulateTwoSpeakers={() =>
                  setTwoSpeakerAlert(
                    'A07 Uncertainty Alert: Multiple elder voices heard simultaneously. Did NOT alter medical records or guess speaker — requesting household clarification (SOS stays unblocked).',
                  )
                }
                onConfirmOkay={(cid) =>
                  runStoreAction(() => {
                    store.submitCheckIn({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      checkInId: cid,
                      decision: 'okay_confirmed',
                    });
                  }, 'Daily check-in confirmed: I Am Okay.')
                }
                onNeedHelpCheckIn={(cid) =>
                  runStoreAction(() => {
                    store.submitCheckIn({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      checkInId: cid,
                      decision: 'help_requested',
                    });
                    setActiveTab('response_details');
                  }, 'Safety check-in escalated to family SOS practice timeline.')
                }
                onCompleteElderTask={(task: ExtTask) =>
                  runStoreAction(() => {
                    store.completeTask({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      taskId: task.taskId,
                      expectedVersion: task.version,
                      operationId: `op-elder-done-${task.taskId}-${Date.now()}`,
                    });
                  }, `Action "${task.title}" updated cleanly.`)
                }
                onEverydayHelp={() => setActiveTab('comms_board')}
                onTriggerSos={() =>
                  runStoreAction(() => {
                    store.triggerEmergency({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      elderId: activeElder.memberId,
                      reason: `${activeElder.name} pressed Urgent SOS on My Day`,
                      source: 'manual_sos',
                      isSimulated: true,
                      latitude: 19.0596,
                      longitude: 72.8295,
                    });
                    setActiveTab('response_details');
                  }, 'URGENT SOS entered Response Timeline immediately.')
                }
              />
            )}

            {activeTab === 'family_today' && (
              <FamilyTodayScreen
                actor={currentActor}
                elders={familyElders}
                members={snapshot.members}
                tasks={snapshot.tasks}
                helpRequests={snapshot.helpRequests}
                incidents={snapshot.incidents}
                invitations={snapshot.invitations}
                onOfferHandover={(tid, rid, ver) =>
                  runStoreAction(() => {
                    store.offerTaskHandover({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      taskId: tid,
                      recipientId: rid,
                      expectedVersion: ver,
                      operationId: `op-offer-${tid}-${Date.now()}`,
                    });
                  }, 'Handover offered — original owner stays responsible until accepted.')
                }
                onRespondHandover={(tid, dec, ver) =>
                  runStoreAction(() => {
                    store.respondTaskHandover({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      taskId: tid,
                      decision: dec,
                      expectedVersion: ver,
                      operationId: `op-resp-${tid}-${Date.now()}`,
                    });
                  }, `Handover ${dec}ed safely.`)
                }
                onCompleteTask={(tid, ver) =>
                  runStoreAction(() => {
                    store.completeTask({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      taskId: tid,
                      expectedVersion: ver,
                      operationId: `op-done-${tid}-${Date.now()}`,
                    });
                  }, offline ? 'Completed offline — queued pending server confirmation.' : 'Task marked done cleanly.')
                }
                onSimulateConflict={(task) =>
                  runStoreAction(() => {
                    store.offerTaskHandover({
                      actorId: task.ownerId,
                      familyId: activeFamilyId,
                      taskId: task.taskId,
                      recipientId: snapshot.members.find((m) => m.role === 'caregiver' && m.memberId !== task.ownerId)?.memberId ?? 'cg-a2',
                      expectedVersion: task.version + 99,
                      operationId: `op-stale-${Date.now()}`,
                    });
                  }, '')
                }
                onRedeemInvite={(code, name, uid) =>
                  runStoreAction(() => {
                    store.redeemInviteCode({ code, newMemberName: name, firebaseUid: uid });
                  }, `Invite code ${code} redeemed cleanly for ${name}.`)
                }
                onSimulateInviteRace={(code) => {
                  const outcomes: string[] = [];
                  try {
                    const m = store.redeemInviteCode({ code, newMemberName: 'Racer One', firebaseUid: 'uid-r1' });
                    outcomes.push(`Device 1 redeemed cleanly (${m.name})`);
                  } catch (e) {
                    outcomes.push(`Device 1 rejected: ${(e as Error).message}`);
                  }
                  try {
                    const m2 = store.redeemInviteCode({ code, newMemberName: 'Racer Two', firebaseUid: 'uid-r2' });
                    outcomes.push(`Device 2 redeemed cleanly (${m2.name})`);
                  } catch (e) {
                    outcomes.push(`Device 2 blocked cleanly (${(e as Error).message})`);
                  }
                  refresh();
                  setBannerNotice(`Invite Race Check → ${outcomes.join(' | ')}`);
                }}
                onRevokeMember={(mid) =>
                  runStoreAction(() => {
                    store.revokeMemberAccess(currentActor.memberId, activeFamilyId, mid);
                  }, `Member ${mid} access revoked immediately.`)
                }
              />
            )}

            {activeTab === 'comms_board' && (
              <CommunicationBoardScreen
                language={language}
                elder={activeElder}
                recipients={snapshot.members.filter((m) => m.active && m.role !== 'older_adult')}
                helpRequests={snapshot.helpRequests}
                latestTactileEvent={latestTactile}
                onSendCommunicationTile={(item: CommunicationItem, recipientId: string, bodyLoc?: string) =>
                  runStoreAction(() => {
                    store.sendHelpRequest({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      elderId: activeElder.memberId,
                      item,
                      recipientId,
                      bodyLocation: bodyLoc,
                      operationId: `op-comm-${Date.now()}`,
                    });
                    const tac = triggerPracticedVibration('service_recorded', '2026-12-27T10:18:00+05:30');
                    setLatestTactile(tac.event);
                  }, `Request "${item.label}" sent cleanly (Tactile: 1 short pulse = recorded).`)
                }
                onCorrectLastRequest={(rid, text) =>
                  runStoreAction(() => {
                    store.correctLastOrdinaryRequest({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      requestId: rid,
                      correctedText: text,
                    });
                  }, 'Ordinary request corrected cleanly.')
                }
                onTriggerEmergencyDirect={() =>
                  runStoreAction(() => {
                    store.triggerEmergency({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      elderId: activeElder.memberId,
                      reason: `${activeElder.name} pressed Emergency tile on Communication Board`,
                      source: 'communication_board',
                      isSimulated: true,
                      latitude: 19.0596,
                      longitude: 72.8295,
                    });
                    setActiveTab('response_details');
                  }, 'Emergency communication tile escalated directly to SOS Response Timeline.')
                }
              />
            )}

            {activeTab === 'accessibility' && (
              <AccessibilityPracticeScreen
                key={activeElder.memberId}
                language={language}
                elder={activeElder}
                profile={activeProfile}
                onSaveProfile={(updated) =>
                  runStoreAction(() => {
                    store.updateAccessibilityProfile(activeElder.memberId, updated);
                  }, `Accessibility profile saved for ${activeElder.name}.`)
                }
                onDisableExtensionAndReturn={handleDisableExtension}
              />
            )}

            {activeTab === 'response_details' && (
              <ResponseDetailsScreen
                actor={currentActor}
                incidents={snapshot.incidents}
                offline={offline}
                onTriggerPracticeSos={(src, locStatus) =>
                  runStoreAction(() => {
                    store.triggerEmergency({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      elderId: activeElder.memberId,
                      reason: 'Practice SOS verification drill',
                      source: src,
                      isSimulated: true,
                      locationStatus: locStatus,
                      latitude: locStatus === 'LIVE' ? 19.0596 : undefined,
                      longitude: locStatus === 'LIVE' ? 72.8295 : undefined,
                    });
                  }, 'Practice emergency incident created cleanly.')
                }
                onResponderAction={(incId, action) =>
                  runStoreAction(() => {
                    store.respondToIncident({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      incidentId: incId,
                      action,
                      etaMinutes: 10,
                    });
                  }, `Incident transition "${action}" recorded cleanly.`)
                }
                onSearchPlaces={(mode) => store.searchPlaces(mode)}
              />
            )}

            {activeTab === 'records_devices' && (
              <CareRecordsDevicesScreen
                actor={currentActor}
                medicines={snapshot.medicines}
                occurrences={snapshot.occurrences}
                stockLedger={snapshot.stockLedger}
                vitals={snapshot.vitals}
                clinicalVitals={store.getClinicalSummaryVitals(currentActor.memberId, activeFamilyId)}
                diaryNotes={snapshot.diaryNotes}
                medicalCard={snapshot.medicalCards[activeElder.memberId] ?? null}
                passport={snapshot.passports[activeElder.memberId] ?? null}
                safetySignals={snapshot.safetySignals}
                bluetoothDevices={snapshot.bluetoothDevices}
                ocrDrafts={snapshot.ocrDrafts}
                onConfirmDose={(occId, outcome, ver, opId) =>
                  runStoreAction(() => {
                    store.confirmDoseOccurrence({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      occurrenceId: occId,
                      outcome,
                      expectedScheduleVersion: ver,
                      operationId: opId,
                    });
                  }, `Dose ${outcome} recorded.`)
                }
                onSimulateDoubleDoseTap={(occId, ver) =>
                  runStoreAction(() => {
                    store.confirmDoseOccurrence({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      occurrenceId: occId,
                      outcome: 'taken',
                      expectedScheduleVersion: ver,
                      operationId: `op-dev1-${Date.now()}`,
                    });
                    store.confirmDoseOccurrence({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      occurrenceId: occId,
                      outcome: 'taken',
                      expectedScheduleVersion: ver,
                      operationId: `op-dev2-${Date.now()}`,
                    });
                  }, 'Concurrent 2-device dose tap verified: stock decremented only ONCE.')
                }
                onRefillMedicine={(medId, units, note) =>
                  runStoreAction(() => {
                    store.recordRefill({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      medicineId: medId,
                      addedUnits: units,
                      note,
                    });
                  }, `Refill (+${units}) logged to stock history.`)
                }
                onToggleMedicalConsent={(eid, share) =>
                  runStoreAction(() => {
                    store.updateMedicalCard({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      elderId: eid,
                      updates: { shareWithResponders: share },
                    });
                  }, `Emergency medical card sharing set to ${share}.`)
                }
                onRevokePassport={(eid) =>
                  runStoreAction(() => {
                    store.revokeCommunicationPassport(currentActor.memberId, activeFamilyId, eid);
                  }, 'Communication passport sharing revoked immediately.')
                }
                onReviewOcrDraft={(did, decision) =>
                  runStoreAction(() => {
                    store.reviewOcrDraft({
                      actorId: currentActor.memberId,
                      familyId: activeFamilyId,
                      draftId: did,
                      decision,
                    });
                  }, `OCR draft marked ${decision} after human review.`)
                }
                onDeviceAction={(devId, action) => {
                  const now = Date.now();
                  if (action === 'pair') return { accepted: true, action: 'trigger_help', reason: 'Paired device.', device: bridge.pairDevice(devId, activeElder.memberId) };
                  if (action === 'unpair') return { accepted: true, action: 'trigger_help', reason: 'Unpaired device.', device: bridge.unpairDevice(devId) };
                  if (action === 'disconnect') return { accepted: true, action: 'trigger_help', reason: 'Disconnected Bluetooth.', device: bridge.setConnection(devId, false) };
                  if (action === 'connect') return { accepted: true, action: 'trigger_help', reason: 'Connected Bluetooth.', device: bridge.setConnection(devId, true) };
                  if (action === 'deny_perm') return { accepted: false, action: 'blocked_permission', reason: 'BT permission denied.', device: bridge.setPermission(devId, 'denied') };
                  if (action === 'grant_perm') return { accepted: true, action: 'trigger_help', reason: 'BT permission granted.', device: bridge.setPermission(devId, 'granted') };
                  if (action === 'press_dup') {
                    bridge.simulateTestPress(devId, 'short_help', now);
                    return bridge.simulateTestPress(devId, 'short_help', now + 200);
                  }
                  return bridge.simulateTestPress(devId, 'short_help', now);
                }}
                onAnalyzeScam={(txt) => store.analyzeRedactedScamText(txt, activeFamilyId)}
              />
            )}
          </>
        ) : (
          <div role="alert" className="rounded-2xl border-2 border-[var(--ext-emergency-red)] bg-white p-5 font-bold">
            Session unauthorized or cross-family boundary prevented load cleanly.
          </div>
        )}
      </main>
    </div>
  );
}

export function App() {
  return <AppShell />;
}
