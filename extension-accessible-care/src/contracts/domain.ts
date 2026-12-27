export type AppLanguage = 'en' | 'hi' | 'mr';

export type FamilyRole = 'older_adult' | 'caregiver' | 'caretaker';

export type VerificationState =
  | 'observed'
  | 'reproduced_locally'
  | 'implemented_in_isolation'
  | 'simulated'
  | 'blocked'
  | 'proposed';

export interface FamilyMemberProfile {
  memberId: string;
  firebaseUid: string;
  familyId: string;
  name: string;
  role: FamilyRole;
  assignedElderIds: string[];
  active: boolean;
  consentScopes: Array<
    | 'view_schedule'
    | 'manage_tasks'
    | 'view_medical_card'
    | 'edit_medical_card'
    | 'view_private_diary'
    | 'manage_stock'
    | 'export_backup'
  >;
  phoneE164?: string;
  preferredLanguage: AppLanguage;
}

export interface FamilyRecord {
  familyId: string;
  familyName: string;
  timeZone: string;
  firebaseProjectId: string;
  addressLabel: string;
  elderIds: string[];
}

export type ReceiveChannel =
  | 'visual_large'
  | 'screen_reader'
  | 'spoken_tts'
  | 'tactile_cadence'
  | 'braille_ready';

export type SendChannel =
  | 'large_touch'
  | 'picture_board'
  | 'switch_scan'
  | 'voice_stt'
  | 'keyboard_only'
  | 'bluetooth_button';

export interface AccessibilityProfile {
  elderId: string;
  receiveChannels: ReceiveChannel[];
  sendChannels: SendChannel[];
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  scanIntervalMs: number;
  repeatLockMs: number;
  temporaryOverrideNote?: string;
  practicedWithName?: string;
  practicedAtIso?: string;
  tactileDistinctionTested: boolean;
}

export type TactileSignalMeaning =
  | 'service_recorded'
  | 'caregiver_accepted'
  | 'help_unconfirmed'
  | 'dispatch_failed';

export interface TactileEvent {
  id: string;
  meaning: TactileSignalMeaning;
  patternMs: number[];
  patternLabel: string;
  occurredAtIso: string;
}

export interface ExtTask {
  taskId: string;
  familyId: string;
  elderId: string;
  title: string;
  description: string;
  kind: 'routine' | 'household' | 'appointment';
  dueAtIso: string;
  ownerId: string;
  ownerName: string;
  ownerRole: FamilyRole;
  createdById: string;
  status: 'open' | 'done';
  version: number;
  pendingHandover?: {
    handoverId: string;
    requesterId: string;
    recipientId: string;
    recipientName: string;
    requestedAtIso: string;
  } | null;
  completedAtIso?: string | null;
  lastSyncedAtIso: string;
  syncState: 'confirmed' | 'pending_offline' | 'stale' | 'failed';
}

export interface CommunicationItem {
  key: 'water' | 'food' | 'toilet' | 'pain' | 'change_position' | 'feeling_cold' | 'family' | 'emergency' | 'favorite';
  label: string;
  spokenPreview: string;
  bodyLocation?: string;
  urgency: 'routine' | 'urgent';
}

export interface HelpRequestRecord {
  requestId: string;
  operationId: string;
  businessKey: string;
  familyId: string;
  elderId: string;
  elderName: string;
  itemKey: CommunicationItem['key'];
  message: string;
  bodyLocation?: string;
  recipientId: string;
  recipientName: string;
  status: 'pending' | 'seen' | 'accepted' | 'corrected' | 'cancelled' | 'escalated';
  createdAtIso: string;
  correctedMessage?: string;
}

export interface MedicineItem {
  medicineId: string;
  familyId: string;
  elderId: string;
  name: string;
  doseLabel: string;
  slot: 'morning' | 'afternoon' | 'evening';
  scheduleVersion: number;
  status: 'active' | 'paused' | 'archived';
  stockUnits: number;
  unitLabel: string;
  lowStockThreshold: number;
}

export interface DoseOccurrence {
  occurrenceId: string;
  medicineId: string;
  familyId: string;
  elderId: string;
  localDate: string;
  slot: 'morning' | 'afternoon' | 'evening';
  scheduleVersion: number;
  timeZone: string;
  status: 'scheduled' | 'taken' | 'skipped' | 'overdue' | 'unknown';
  confirmedAtIso?: string;
  confirmedById?: string;
  stockEffectApplied: boolean;
  lastOperationId?: string;
}

export interface StockLedgerEntry {
  entryId: string;
  medicineId: string;
  delta: number;
  reason: 'dose_taken' | 'refill' | 'manual_correction';
  actorId: string;
  occurrenceId?: string;
  note: string;
  createdAtIso: string;
}

export interface SafetyCheckIn {
  checkInId: string;
  familyId: string;
  elderId: string;
  localDate: string;
  dueAtIso: string;
  status: 'scheduled' | 'okay_confirmed' | 'help_requested' | 'missed';
  confirmedAtIso?: string;
  note?: string;
}

export interface ResponderEntry {
  responderId: string;
  responderName: string;
  role: FamilyRole;
  seenAtIso?: string;
  acceptedAtIso?: string;
  commitment: 'none' | 'acknowledged' | 'i_am_coming';
  expectedArrivalMinutes?: number;
  arrivalStatus: 'not_arrived' | 'arrived_reported' | 'arrived_verified' | 'missed_deadline';
  arrivedAtIso?: string;
  isLead: boolean;
}

export interface ExtEmergencyIncident {
  incidentId: string;
  familyId: string;
  elderId: string;
  elderName: string;
  reason: string;
  source: 'manual_sos' | 'communication_board' | 'fall_confirmed' | 'unsafe_checkin' | 'bluetooth_button';
  isSimulated: boolean;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'HELP_ON_THE_WAY' | 'RESOLVED' | 'CANCELLED';
  createdAtIso: string;
  serverTimeIso: string;
  timeZone: string;
  locationStatus: 'LIVE' | 'STALE' | 'PERMISSION_DENIED' | 'UNAVAILABLE' | 'OFFLINE' | 'STOPPED';
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  addressLabel?: string;
  locationCapturedAtIso?: string;
  responders: ResponderEntry[];
  timeline: Array<{ tsIso: string; text: string }>;
  followUpReopenedCount: number;
}

export interface PlacesFacility {
  placeId: string;
  name: string;
  category: 'hospital' | 'clinic' | 'pharmacy';
  distanceKm: number;
  address: string;
  phone?: string;
  openNow?: boolean;
  source: 'places_api' | 'offline_fallback';
}

export interface VitalReading {
  readingId: string;
  familyId: string;
  elderId: string;
  recordedAtIso: string;
  bpSystolic: number;
  bpDiastolic: number;
  heartRateBpm: number;
  spo2Percent: number;
  deviceLabel: string;
  origin: 'manual' | 'imported' | 'wearable' | 'simulated';
  consented: boolean;
  stale: boolean;
}

export interface WellnessDiaryNote {
  entryId: string;
  familyId: string;
  elderId: string;
  authorId: string;
  authorName: string;
  mood: 'calm' | 'happy' | 'tired' | 'anxious' | 'unwell';
  note: string;
  sharedWithFamily: boolean;
  recordedAtIso: string;
}

export interface EmergencyMedicalCard {
  elderId: string;
  familyId: string;
  fullName: string;
  bloodGroup?: string;
  allergies?: string;
  conditions?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  sourceLabel: string;
  lastReviewedIso?: string;
  shareWithResponders: boolean;
  revokedAtIso?: string;
}

export interface CommunicationPassport {
  elderId: string;
  preferredLanguage: AppLanguage;
  howToApproach: string;
  yesSignal: string;
  noSignal: string;
  interpreterName: string;
  fallbackPlanIfTechFails: string;
  shareToken?: string;
  expiresAtIso?: string;
  revoked: boolean;
}

export interface HomeSafetySignal {
  signalId: string;
  familyId: string;
  roomLabel: string;
  checkType: 'bathroom_dwell' | 'safe_zone_exit' | 'position_change' | 'device_battery';
  status: 'ok' | 'welfare_prompt' | 'unknown_stale' | 'paused';
  lastHeartbeatIso: string;
  hoursWindow: string;
  nonCameraOnly: true;
  pauseReason?: string;
}

export interface BluetoothAssistDevice {
  deviceId: string;
  label: string;
  kind: 'bedside_button' | 'watch' | 'band' | 'walking_stick';
  pairedElderId?: string;
  batteryPercent: number;
  permissionState: 'granted' | 'denied';
  connected: boolean;
  lastEventIso?: string;
  lastEventStale: boolean;
  duplicateCooldownMs: number;
  hasIndependentCellular: boolean;
}

export interface OcrPrescriptionDraft {
  draftId: string;
  medicineName: string;
  doseLabel: string;
  confidencePercent: number;
  uncertainFields: string[];
  duplicateWarning?: string;
  sourceFileName: string;
  uploadedAtIso: string;
  reviewStatus: 'pending_human_review' | 'approved' | 'rejected';
}

export interface ScamAnalysisResult {
  analysisId: string;
  redactedPreview: string;
  riskLevel: 'high_pressure' | 'otp_or_payment_flag' | 'needs_family_review';
  flags: string[];
  advisory: string;
  trustedPersonName: string;
  trustedPersonPhone: string;
}

export interface FamilyInvitationCode {
  code: string;
  familyId: string;
  role: FamilyRole;
  expiresAtIso: string;
  redeemedByUid?: string;
  redeemedAtIso?: string;
  status: 'active' | 'redeemed' | 'expired';
}

export interface ContractEnvelope {
  familyId: string;
  elderId: string;
  actorId: string;
  resourceId: string;
  version: number;
  source: string;
  eventId: string;
  operationId: string;
  businessKey: string;
  serverTimeIso: string;
  timeZone: string;
}
