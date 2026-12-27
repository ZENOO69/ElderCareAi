import type {
  AccessibilityProfile,
  BluetoothAssistDevice,
  CommunicationItem,
  CommunicationPassport,
  DoseOccurrence,
  EmergencyMedicalCard,
  ExtEmergencyIncident,
  ExtTask,
  FamilyInvitationCode,
  FamilyMemberProfile,
  FamilyRecord,
  HelpRequestRecord,
  HomeSafetySignal,
  MedicineItem,
  OcrPrescriptionDraft,
  PlacesFacility,
  SafetyCheckIn,
  ScamAnalysisResult,
  StockLedgerEntry,
  VitalReading,
  WellnessDiaryNote,
} from '@ext/contracts/domain';
import {
  SYNTHETIC_FAMILIES,
  SYNTHETIC_MEMBERS,
  SYNTHETIC_NEARBY_PLACES,
  TODAY_IST,
  buildInitialAccessibilityProfiles,
  buildInitialBluetoothDevices,
  buildInitialCheckIns,
  buildInitialDiaryNotes,
  buildInitialHelpRequests,
  buildInitialIncidents,
  buildInitialInvites,
  buildInitialMedicalCards,
  buildInitialMedicines,
  buildInitialOccurrences,
  buildInitialOcrDrafts,
  buildInitialPassports,
  buildInitialSafetySignals,
  buildInitialTasks,
  buildInitialVitals,
} from '@ext/fixtures/syntheticFamilies';

export class AdapterError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface AdapterSnapshot {
  families: FamilyRecord[];
  members: FamilyMemberProfile[];
  tasks: ExtTask[];
  medicines: MedicineItem[];
  occurrences: DoseOccurrence[];
  stockLedger: StockLedgerEntry[];
  checkIns: SafetyCheckIn[];
  incidents: ExtEmergencyIncident[];
  helpRequests: HelpRequestRecord[];
  vitals: VitalReading[];
  diaryNotes: WellnessDiaryNote[];
  medicalCards: Record<string, EmergencyMedicalCard>;
  passports: Record<string, CommunicationPassport>;
  accessibilityProfiles: Record<string, AccessibilityProfile>;
  safetySignals: HomeSafetySignal[];
  bluetoothDevices: BluetoothAssistDevice[];
  ocrDrafts: OcrPrescriptionDraft[];
  invitations: FamilyInvitationCode[];
  offlineQueueCount: number;
}

const DEFAULT_ISO = `${TODAY_IST}T10:15:00+05:30`;

export class CareSetuExtensionStore {
  private families: FamilyRecord[] = SYNTHETIC_FAMILIES.map((f) => ({ ...f, elderIds: [...f.elderIds] }));
  private members: FamilyMemberProfile[] = SYNTHETIC_MEMBERS.map((m) => ({
    ...m,
    assignedElderIds: [...m.assignedElderIds],
    consentScopes: [...m.consentScopes],
  }));
  private tasks: ExtTask[] = buildInitialTasks();
  private medicines: MedicineItem[] = buildInitialMedicines();
  private occurrences: DoseOccurrence[] = buildInitialOccurrences();
  private stockLedger: StockLedgerEntry[] = [];
  private checkIns: SafetyCheckIn[] = buildInitialCheckIns();
  private incidents: ExtEmergencyIncident[] = buildInitialIncidents();
  private helpRequests: HelpRequestRecord[] = buildInitialHelpRequests();
  private vitals: VitalReading[] = buildInitialVitals();
  private diaryNotes: WellnessDiaryNote[] = buildInitialDiaryNotes();
  private medicalCards: Record<string, EmergencyMedicalCard> = buildInitialMedicalCards();
  private passports: Record<string, CommunicationPassport> = buildInitialPassports();
  private accessibilityProfiles: Record<string, AccessibilityProfile> = buildInitialAccessibilityProfiles();
  private safetySignals: HomeSafetySignal[] = buildInitialSafetySignals();
  private bluetoothDevices: BluetoothAssistDevice[] = buildInitialBluetoothDevices();
  private ocrDrafts: OcrPrescriptionDraft[] = buildInitialOcrDrafts();
  private invitations: FamilyInvitationCode[] = buildInitialInvites();
  private processedOperations = new Set<string>();
  private offlineMode = false;
  private offlineQueue: Array<() => void> = [];

  getOfflineMode(): boolean {
    return this.offlineMode;
  }

  setOfflineMode(offline: boolean): void {
    this.offlineMode = offline;
    if (!offline && this.offlineQueue.length > 0) {
      const pending = [...this.offlineQueue];
      this.offlineQueue = [];
      for (const fn of pending) {
        fn();
      }
    }
  }

  private requireMember(actorId: string, familyId: string): FamilyMemberProfile {
    const actor = this.members.find((m) => m.memberId === actorId && m.active);
    if (!actor) {
      throw new AdapterError(401, 'Authentication missing or member access revoked.');
    }
    if (actor.familyId !== familyId) {
      throw new AdapterError(403, 'Cross-family access denied.');
    }
    return actor;
  }

  private requireCaregiver(actorId: string, familyId: string): FamilyMemberProfile {
    const actor = this.requireMember(actorId, familyId);
    if (actor.role !== 'caregiver') {
      throw new AdapterError(403, 'Caregiver role required for this action.');
    }
    return actor;
  }

  getMemberById(memberId: string): FamilyMemberProfile | undefined {
    return this.members.find((m) => m.memberId === memberId);
  }

  getSnapshotForActor(actorId: string, familyId: string): AdapterSnapshot {
    const actor = this.requireMember(actorId, familyId);
    const sameFamilyTasks = this.tasks.filter((t) => t.familyId === familyId);
    const visibleTasks =
      actor.role === 'caretaker'
        ? sameFamilyTasks.filter(
            (t) => t.ownerId === actor.memberId || t.pendingHandover?.recipientId === actor.memberId,
          )
        : sameFamilyTasks;

    const visibleCards: Record<string, EmergencyMedicalCard> = {};
    if (actor.role === 'caregiver' && actor.consentScopes.includes('view_medical_card')) {
      for (const [eid, card] of Object.entries(this.medicalCards)) {
        if (card.familyId === familyId && !card.revokedAtIso) {
          visibleCards[eid] = { ...card };
        }
      }
    }

    const visibleDiary =
      actor.role === 'older_adult'
        ? this.diaryNotes.filter((n) => n.familyId === familyId)
        : actor.role === 'caregiver' && actor.consentScopes.includes('view_private_diary')
          ? this.diaryNotes.filter((n) => n.familyId === familyId && n.sharedWithFamily)
          : [];

    const visibleMedicines =
      actor.role === 'caretaker'
        ? []
        : this.medicines.filter((m) => m.familyId === familyId);
    const visibleOccurrences =
      actor.role === 'caretaker'
        ? []
        : this.occurrences.filter((o) => o.familyId === familyId);

    return {
      families: this.families.filter((f) => f.familyId === familyId),
      members: this.members.filter((m) => m.familyId === familyId),
      tasks: visibleTasks,
      medicines: visibleMedicines,
      occurrences: visibleOccurrences,
      stockLedger: actor.role === 'caregiver' ? [...this.stockLedger] : [],
      checkIns: this.checkIns.filter((c) => c.familyId === familyId),
      incidents: this.incidents.filter((i) => i.familyId === familyId),
      helpRequests: this.helpRequests.filter((h) => h.familyId === familyId),
      vitals: actor.role === 'caretaker' ? [] : this.vitals.filter((v) => v.familyId === familyId),
      diaryNotes: visibleDiary,
      medicalCards: visibleCards,
      passports: Object.fromEntries(
        Object.entries(this.passports).filter(
          ([eid]) => this.members.find((m) => m.memberId === eid)?.familyId === familyId && !this.passports[eid].revoked,
        ),
      ),
      accessibilityProfiles: { ...this.accessibilityProfiles },
      safetySignals: this.safetySignals.filter((s) => s.familyId === familyId),
      bluetoothDevices: [...this.bluetoothDevices],
      ocrDrafts: actor.role === 'caregiver' ? [...this.ocrDrafts] : [],
      invitations: actor.role === 'caregiver' ? this.invitations.filter((i) => i.familyId === familyId) : [],
      offlineQueueCount: this.offlineQueue.length,
    };
  }

  redeemInviteCode(params: {
    code: string;
    newMemberName: string;
    firebaseUid: string;
    nowIso?: string;
  }): FamilyMemberProfile {
    const cleanCode = params.code.trim().toUpperCase();
    const inv = this.invitations.find((item) => item.code === cleanCode);
    if (!inv) {
      throw new AdapterError(404, 'Invitation code not found.');
    }
    const nowIso = params.nowIso ?? DEFAULT_ISO;
    if (inv.status === 'expired' || Date.parse(inv.expiresAtIso) < Date.parse(nowIso)) {
      inv.status = 'expired';
      throw new AdapterError(410, 'Invitation code has expired.');
    }
    if (inv.status === 'redeemed') {
      throw new AdapterError(409, 'Invitation code already redeemed by another device.');
    }

    inv.status = 'redeemed';
    inv.redeemedByUid = params.firebaseUid;
    inv.redeemedAtIso = nowIso;

    const family = this.families.find((f) => f.familyId === inv.familyId);
    const created: FamilyMemberProfile = {
      memberId: `mem-${Math.random().toString(36).slice(2, 8)}`,
      firebaseUid: params.firebaseUid,
      familyId: inv.familyId,
      name: params.newMemberName.trim(),
      role: inv.role,
      assignedElderIds: family ? [...family.elderIds] : [],
      active: true,
      consentScopes: inv.role === 'older_adult' ? ['view_schedule'] : ['view_schedule', 'manage_tasks'],
      preferredLanguage: 'en',
    };
    this.members.push(created);
    return created;
  }

  revokeMemberAccess(actorId: string, familyId: string, targetMemberId: string): void {
    this.requireCaregiver(actorId, familyId);
    const target = this.members.find((m) => m.memberId === targetMemberId && m.familyId === familyId);
    if (!target) {
      throw new AdapterError(404, 'Member not found in family.');
    }
    target.active = false;
  }

  offerTaskHandover(params: {
    actorId: string;
    familyId: string;
    taskId: string;
    recipientId: string;
    expectedVersion: number;
    operationId: string;
  }): ExtTask {
    const actor = this.requireMember(params.actorId, params.familyId);
    if (actor.role === 'older_adult') {
      throw new AdapterError(403, 'Older adult cannot transfer caregiver tasks.');
    }
    const task = this.tasks.find((t) => t.taskId === params.taskId && t.familyId === params.familyId);
    if (!task) {
      throw new AdapterError(404, 'Task unavailable in this family.');
    }
    if (this.processedOperations.has(params.operationId)) {
      return { ...task };
    }
    if (task.status === 'done') {
      throw new AdapterError(409, 'Completed task cannot be transferred.');
    }
    if (task.ownerId !== actor.memberId) {
      throw new AdapterError(403, 'Only the current owner can offer a handover.');
    }
    if (task.version !== params.expectedVersion) {
      throw new AdapterError(409, `Stale version ${params.expectedVersion}; server is at version ${task.version}.`);
    }
    const recipient = this.requireMember(params.recipientId, params.familyId);
    if (recipient.role === 'older_adult') {
      throw new AdapterError(400, 'Tasks can only be handed over to an active caregiver or caretaker.');
    }
    this.processedOperations.add(params.operationId);
    task.version += 1;
    task.pendingHandover = {
      handoverId: `hnd-${Date.now()}`,
      requesterId: actor.memberId,
      recipientId: recipient.memberId,
      recipientName: recipient.name,
      requestedAtIso: DEFAULT_ISO,
    };
    task.lastSyncedAtIso = DEFAULT_ISO;
    return { ...task };
  }

  respondTaskHandover(params: {
    actorId: string;
    familyId: string;
    taskId: string;
    decision: 'accept' | 'decline';
    expectedVersion: number;
    operationId: string;
  }): ExtTask {
    const actor = this.requireMember(params.actorId, params.familyId);
    const task = this.tasks.find((t) => t.taskId === params.taskId && t.familyId === params.familyId);
    if (!task || !task.pendingHandover) {
      throw new AdapterError(404, 'No pending handover found for this task.');
    }
    if (this.processedOperations.has(params.operationId)) {
      return { ...task };
    }
    if (task.pendingHandover.recipientId !== actor.memberId) {
      throw new AdapterError(403, 'Only the named recipient can respond to this handover.');
    }
    if (task.version !== params.expectedVersion) {
      throw new AdapterError(409, `Stale version ${params.expectedVersion}; server is at version ${task.version}.`);
    }
    this.processedOperations.add(params.operationId);
    task.version += 1;
    if (params.decision === 'accept') {
      task.ownerId = actor.memberId;
      task.ownerName = actor.name;
      task.ownerRole = actor.role;
    }
    task.pendingHandover = null;
    task.lastSyncedAtIso = DEFAULT_ISO;
    return { ...task };
  }

  completeTask(params: {
    actorId: string;
    familyId: string;
    taskId: string;
    expectedVersion: number;
    operationId: string;
  }): ExtTask {
    const actor = this.requireMember(params.actorId, params.familyId);
    const task = this.tasks.find((t) => t.taskId === params.taskId && t.familyId === params.familyId);
    if (!task) {
      throw new AdapterError(404, 'Task not found.');
    }
    if (this.processedOperations.has(params.operationId)) {
      return { ...task };
    }
    if (actor.role === 'older_adult' && task.ownerId !== actor.memberId) {
      throw new AdapterError(403, 'Older adult cannot complete caregiver-owned task.');
    }
    if (actor.role === 'caretaker' && task.ownerId !== actor.memberId) {
      throw new AdapterError(403, 'Caretaker can only complete assigned tasks.');
    }
    if (task.version !== params.expectedVersion) {
      throw new AdapterError(409, `Stale version ${params.expectedVersion}; reload latest task.`);
    }

    const applyComplete = () => {
      task.status = 'done';
      task.version += 1;
      task.pendingHandover = null;
      task.completedAtIso = DEFAULT_ISO;
      task.syncState = 'confirmed';
      task.lastSyncedAtIso = DEFAULT_ISO;
    };

    this.processedOperations.add(params.operationId);
    if (this.offlineMode) {
      task.syncState = 'pending_offline';
      this.offlineQueue.push(applyComplete);
      return { ...task };
    }
    applyComplete();
    return { ...task };
  }

  confirmDoseOccurrence(params: {
    actorId: string;
    familyId: string;
    occurrenceId: string;
    outcome: 'taken' | 'skipped';
    expectedScheduleVersion: number;
    operationId: string;
  }): { occurrence: DoseOccurrence; medicine: MedicineItem; warning?: string } {
    const actor = this.requireMember(params.actorId, params.familyId);
    if (actor.role === 'caretaker') {
      throw new AdapterError(403, 'Caretaker assignment alone does not permit clinical dose modifications.');
    }
    const occ = this.occurrences.find((o) => o.occurrenceId === params.occurrenceId && o.familyId === params.familyId);
    if (!occ) {
      throw new AdapterError(404, 'Scheduled dose occurrence not found.');
    }
    const med = this.medicines.find((m) => m.medicineId === occ.medicineId && m.familyId === params.familyId);
    if (!med) {
      throw new AdapterError(404, 'Medicine record not found.');
    }
    if (occ.scheduleVersion !== params.expectedScheduleVersion) {
      throw new AdapterError(409, 'Schedule version changed since screen opened; refresh medicines.');
    }

    if (
      occ.lastOperationId === params.operationId ||
      (occ.status === 'taken' && params.outcome === 'taken') ||
      (occ.status === 'skipped' && params.outcome === 'skipped')
    ) {
      return {
        occurrence: { ...occ },
        medicine: { ...med },
        warning: 'Replay ignored — prior confirmation preserved with a single stock effect.',
      };
    }

    if (occ.status === 'taken' && params.outcome === 'skipped') {
      throw new AdapterError(409, 'Cannot silently change an already confirmed dose to skipped.');
    }

    occ.status = params.outcome;
    occ.confirmedAtIso = DEFAULT_ISO;
    occ.confirmedById = actor.memberId;
    occ.lastOperationId = params.operationId;

    if (params.outcome === 'taken' && !occ.stockEffectApplied) {
      occ.stockEffectApplied = true;
      if (med.stockUnits > 0) {
        med.stockUnits -= 1;
        this.stockLedger.unshift({
          entryId: `stk-${Date.now()}`,
          medicineId: med.medicineId,
          delta: -1,
          reason: 'dose_taken',
          actorId: actor.memberId,
          occurrenceId: occ.occurrenceId,
          note: `Confirmed ${occ.slot} dose once`,
          createdAtIso: DEFAULT_ISO,
        });
      } else {
        return {
          occurrence: { ...occ },
          medicine: { ...med },
          warning: 'Dose confirmed clinically, but stock inventory is 0. Record a refill or audit discrepancy.',
        };
      }
    }

    return { occurrence: { ...occ }, medicine: { ...med } };
  }

  recordRefill(params: {
    actorId: string;
    familyId: string;
    medicineId: string;
    addedUnits: number;
    note: string;
  }): MedicineItem {
    this.requireCaregiver(params.actorId, params.familyId);
    if (params.addedUnits <= 0) {
      throw new AdapterError(400, 'Refill units must be positive.');
    }
    const med = this.medicines.find((m) => m.medicineId === params.medicineId && m.familyId === params.familyId);
    if (!med) {
      throw new AdapterError(404, 'Medicine unavailable in this family.');
    }
    med.stockUnits += params.addedUnits;
    this.stockLedger.unshift({
      entryId: `ref-${Date.now()}`,
      medicineId: med.medicineId,
      delta: params.addedUnits,
      reason: 'refill',
      actorId: params.actorId,
      note: params.note.trim() || 'Authorized pharmacy refill',
      createdAtIso: DEFAULT_ISO,
    });
    return { ...med };
  }

  submitCheckIn(params: {
    actorId: string;
    familyId: string;
    checkInId: string;
    decision: 'okay_confirmed' | 'help_requested';
    note?: string;
  }): { checkIn: SafetyCheckIn; createdIncident?: ExtEmergencyIncident } {
    this.requireMember(params.actorId, params.familyId);
    const item = this.checkIns.find((c) => c.checkInId === params.checkInId && c.familyId === params.familyId);
    if (!item) {
      throw new AdapterError(404, 'Check-in not found.');
    }
    item.status = params.decision;
    item.confirmedAtIso = DEFAULT_ISO;
    item.note = params.note;

    if (params.decision === 'help_requested') {
      const incident = this.triggerEmergency({
        actorId: params.actorId,
        familyId: params.familyId,
        elderId: item.elderId,
        reason: params.note || 'Elder tapped I Need Help in Daily Safety Check-In',
        source: 'unsafe_checkin',
        isSimulated: true,
      });
      return { checkIn: { ...item }, createdIncident: incident };
    }
    return { checkIn: { ...item } };
  }

  sendHelpRequest(params: {
    actorId: string;
    familyId: string;
    elderId: string;
    item: CommunicationItem;
    recipientId: string;
    operationId: string;
    bodyLocation?: string;
  }): HelpRequestRecord {
    this.requireMember(params.actorId, params.familyId);
    const elder = this.requireMember(params.elderId, params.familyId);
    const recipient = this.requireMember(params.recipientId, params.familyId);
    const existing = this.helpRequests.find((h) => h.operationId === params.operationId);
    if (existing) return existing;

    const req: HelpRequestRecord = {
      requestId: `hrq-${Date.now()}`,
      operationId: params.operationId,
      businessKey: `${params.elderId}:${params.item.key}:${TODAY_IST}`,
      familyId: params.familyId,
      elderId: elder.memberId,
      elderName: elder.name,
      itemKey: params.item.key,
      message: params.item.spokenPreview,
      bodyLocation: params.bodyLocation,
      recipientId: recipient.memberId,
      recipientName: recipient.name,
      status: 'pending',
      createdAtIso: DEFAULT_ISO,
    };
    this.helpRequests.unshift(req);
    return req;
  }

  correctLastOrdinaryRequest(params: {
    actorId: string;
    familyId: string;
    requestId: string;
    correctedText: string;
  }): HelpRequestRecord {
    this.requireMember(params.actorId, params.familyId);
    const req = this.helpRequests.find((h) => h.requestId === params.requestId && h.familyId === params.familyId);
    if (!req) {
      throw new AdapterError(404, 'Request not found.');
    }
    if (req.itemKey === 'emergency') {
      throw new AdapterError(409, 'Emergency SOS cannot be silently downgraded; cancel/resolve in emergency timeline.');
    }
    req.status = 'corrected';
    req.correctedMessage = params.correctedText.trim();
    return { ...req };
  }

  triggerEmergency(params: {
    actorId: string;
    familyId: string;
    elderId: string;
    reason: string;
    source: ExtEmergencyIncident['source'];
    isSimulated: boolean;
    locationStatus?: ExtEmergencyIncident['locationStatus'];
    latitude?: number;
    longitude?: number;
  }): ExtEmergencyIncident {
    this.requireMember(params.actorId, params.familyId);
    const elder = this.requireMember(params.elderId, params.familyId);
    const existingActive = this.incidents.find(
      (i) =>
        i.familyId === params.familyId &&
        i.elderId === params.elderId &&
        (i.status === 'ACTIVE' || i.status === 'ACKNOWLEDGED' || i.status === 'HELP_ON_THE_WAY'),
    );
    if (existingActive) {
      return existingActive;
    }

    const inc: ExtEmergencyIncident = {
      incidentId: `ext-emg-${Date.now().toString(36)}`,
      familyId: params.familyId,
      elderId: elder.memberId,
      elderName: elder.name,
      reason: params.reason,
      source: params.source,
      isSimulated: params.isSimulated,
      status: 'ACTIVE',
      createdAtIso: DEFAULT_ISO,
      serverTimeIso: DEFAULT_ISO,
      timeZone: 'Asia/Kolkata',
      locationStatus: params.locationStatus ?? (params.latitude !== undefined ? 'LIVE' : 'PERMISSION_DENIED'),
      latitude: params.latitude,
      longitude: params.longitude,
      accuracyMeters: params.latitude !== undefined ? 14 : undefined,
      addressLabel: params.latitude !== undefined ? 'Bandra West, Mumbai [SYNTHETIC]' : 'Location permission denied — manual address shown',
      locationCapturedAtIso: params.latitude !== undefined ? DEFAULT_ISO : undefined,
      responders: [],
      timeline: [
        {
          tsIso: DEFAULT_ISO,
          text: `${params.isSimulated ? '[PRACTICE] ' : ''}Alert raised for ${elder.name}: ${params.reason}`,
        },
      ],
      followUpReopenedCount: 0,
    };
    this.incidents.unshift(inc);
    return inc;
  }

  respondToIncident(params: {
    actorId: string;
    familyId: string;
    incidentId: string;
    action: 'seen' | 'acknowledge' | 'i_am_coming' | 'arrived_reported' | 'missed_arrival' | 'resolve';
    etaMinutes?: number;
  }): ExtEmergencyIncident {
    const actor = this.requireMember(params.actorId, params.familyId);
    const inc = this.incidents.find((i) => i.incidentId === params.incidentId && i.familyId === params.familyId);
    if (!inc) throw new AdapterError(404, 'Incident not found.');
    if (inc.status === 'RESOLVED' || inc.status === 'CANCELLED') {
      throw new AdapterError(409, 'Closed incident cannot reopen from delayed action.');
    }

    let entry = inc.responders.find((r) => r.responderId === actor.memberId);
    if (!entry) {
      entry = {
        responderId: actor.memberId,
        responderName: actor.name,
        role: actor.role,
        commitment: 'none',
        arrivalStatus: 'not_arrived',
        isLead: inc.responders.length === 0,
      };
      inc.responders.push(entry);
    }

    if (params.action === 'seen') {
      entry.seenAtIso = DEFAULT_ISO;
      inc.timeline.push({ tsIso: DEFAULT_ISO, text: `${actor.name} opened alert (Seen — not yet coming).` });
    } else if (params.action === 'acknowledge') {
      entry.acceptedAtIso = DEFAULT_ISO;
      entry.commitment = 'acknowledged';
      if (inc.status === 'ACTIVE') inc.status = 'ACKNOWLEDGED';
      inc.timeline.push({ tsIso: DEFAULT_ISO, text: `${actor.name} acknowledged incident.` });
    } else if (params.action === 'i_am_coming') {
      entry.acceptedAtIso = entry.acceptedAtIso ?? DEFAULT_ISO;
      entry.commitment = 'i_am_coming';
      entry.expectedArrivalMinutes = params.etaMinutes ?? 10;
      inc.status = 'HELP_ON_THE_WAY';
      inc.timeline.push({
        tsIso: DEFAULT_ISO,
        text: `${actor.name} committed "I Am Coming" (ETA ${entry.expectedArrivalMinutes} min). Prior responders preserved.`,
      });
    } else if (params.action === 'arrived_reported') {
      entry.arrivalStatus = 'arrived_reported';
      entry.arrivedAtIso = DEFAULT_ISO;
      inc.timeline.push({ tsIso: DEFAULT_ISO, text: `${actor.name} reported on-site arrival.` });
    } else if (params.action === 'missed_arrival') {
      entry.arrivalStatus = 'missed_deadline';
      inc.followUpReopenedCount += 1;
      inc.status = 'ACKNOWLEDGED';
      inc.timeline.push({
        tsIso: DEFAULT_ISO,
        text: `Missed arrival deadline for ${actor.name} — follow-up reopened without deleting prior commitment.`,
      });
    } else if (params.action === 'resolve') {
      if (actor.role !== 'caregiver') {
        throw new AdapterError(403, 'Caregiver confirmation required to resolve.');
      }
      inc.status = 'RESOLVED';
      inc.timeline.push({ tsIso: DEFAULT_ISO, text: `Marked Safe & Resolved by ${actor.name}.` });
    }

    return { ...inc, responders: [...inc.responders], timeline: [...inc.timeline] };
  }

  searchPlaces(mode: 'ok' | 'denied_location' | 'quota_exceeded' | 'disabled_api'): {
    facilities: PlacesFacility[];
    errorNote?: string;
  } {
    if (mode === 'denied_location') {
      return {
        facilities: SYNTHETIC_NEARBY_PLACES,
        errorNote: 'Location permission denied — showing household Bandra West fallback directory. Manual SOS remains active.',
      };
    }
    if (mode === 'quota_exceeded') {
      return {
        facilities: [],
        errorNote: 'Google Places quota exceeded (429). Use Call 112 or saved emergency contacts.',
      };
    }
    if (mode === 'disabled_api') {
      return {
        facilities: [],
        errorNote: 'Places API disabled for key/project. External Google Maps links remain available.',
      };
    }
    return {
      facilities: SYNTHETIC_NEARBY_PLACES.map((f) => ({ ...f, source: 'places_api' })),
    };
  }

  getClinicalSummaryVitals(actorId: string, familyId: string): VitalReading[] {
    this.requireMember(actorId, familyId);
    return this.vitals.filter((v) => v.familyId === familyId && v.origin !== 'simulated');
  }

  updateMedicalCard(params: {
    actorId: string;
    familyId: string;
    elderId: string;
    updates: Partial<Pick<EmergencyMedicalCard, 'bloodGroup' | 'allergies' | 'conditions' | 'shareWithResponders'>>;
  }): EmergencyMedicalCard {
    const actor = this.requireCaregiver(params.actorId, params.familyId);
    if (!actor.consentScopes.includes('edit_medical_card')) {
      throw new AdapterError(403, 'Missing edit_medical_card consent scope.');
    }
    const existing = this.medicalCards[params.elderId];
    if (!existing || existing.familyId !== params.familyId) {
      throw new AdapterError(404, 'Medical card not found in family.');
    }
    const updated: EmergencyMedicalCard = {
      ...existing,
      ...params.updates,
      revokedAtIso: params.updates.shareWithResponders === false ? DEFAULT_ISO : undefined,
      lastReviewedIso: DEFAULT_ISO,
    };
    this.medicalCards[params.elderId] = updated;
    return { ...updated };
  }

  revokeCommunicationPassport(actorId: string, familyId: string, elderId: string): void {
    this.requireCaregiver(actorId, familyId);
    const card = this.passports[elderId];
    if (card) {
      card.revoked = true;
      card.shareToken = undefined;
    }
  }

  reviewOcrDraft(params: {
    actorId: string;
    familyId: string;
    draftId: string;
    decision: 'approved' | 'rejected';
  }): OcrPrescriptionDraft {
    this.requireCaregiver(params.actorId, params.familyId);
    const draft = this.ocrDrafts.find((d) => d.draftId === params.draftId);
    if (!draft) throw new AdapterError(404, 'OCR draft not found.');
    draft.reviewStatus = params.decision;
    return { ...draft };
  }

  analyzeRedactedScamText(redactedText: string, familyId: string): ScamAnalysisResult {
    const clean = redactedText
      .replace(/\b\d{4,8}\b/g, '[REDACTED_NUMBER]')
      .replace(/https?:\/\/\S+/gi, '[LINK_NOT_OPENED]');
    const lowered = redactedText.toLowerCase();
    const flags: string[] = [];
    if (/otp|pin|cvv|password/.test(lowered)) {
      flags.push('Requests OTP/PIN/secret — legitimate banks and pensions never ask for OTPs.');
    }
    if (/urgent|blocked|kyc|immediately|freeze|police|arrest/.test(lowered)) {
      flags.push('High-pressure urgency / fear tactic detected.');
    }
    if (/upi|pay|transfer|fee|rs\.?|₹/.test(lowered)) {
      flags.push('Suspicious payment / transfer instruction.');
    }
    const familyMember = this.members.find((m) => m.familyId === familyId && m.role === 'caregiver');
    return {
      analysisId: `scam-${Date.now()}`,
      redactedPreview: clean,
      riskLevel: flags.length >= 2 ? 'otp_or_payment_flag' : flags.length === 1 ? 'high_pressure' : 'needs_family_review',
      flags:
        flags.length > 0
          ? flags
          : ['No obvious keyword trigger found, but no automated tool can guarantee a message is safe.'],
      advisory: 'Links are never opened automatically and SMS inboxes are never read. Verify with your saved trusted family member.',
      trustedPersonName: familyMember?.name ?? 'Saved Trusted Family Member',
      trustedPersonPhone: familyMember?.phoneE164 ?? '+919900000102',
    };
  }

  updateAccessibilityProfile(elderId: string, profile: AccessibilityProfile): AccessibilityProfile {
    this.accessibilityProfiles[elderId] = { ...profile };
    return { ...this.accessibilityProfiles[elderId] };
  }
}
