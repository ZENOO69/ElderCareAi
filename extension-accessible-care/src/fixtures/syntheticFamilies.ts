import type {
  AccessibilityProfile,
  BluetoothAssistDevice,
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
  VitalReading,
  WellnessDiaryNote,
} from '@ext/contracts/domain';

export const SYNTHETIC_FAMILIES: FamilyRecord[] = [
  {
    familyId: 'fam-a-sharma',
    familyName: 'Sharma Family Home (Synthetic Family A)',
    timeZone: 'Asia/Kolkata',
    firebaseProjectId: 'caresetu-77376',
    addressLabel: 'Bandra West, Mumbai, Maharashtra 400050 [SYNTHETIC]',
    elderIds: ['elder-a1', 'elder-a2'],
  },
  {
    familyId: 'fam-b-deshmukh',
    familyName: 'Deshmukh Household (Synthetic Family B)',
    timeZone: 'Asia/Kolkata',
    firebaseProjectId: 'caresetu-77376',
    addressLabel: 'Kothrud, Pune, Maharashtra 411038 [SYNTHETIC]',
    elderIds: ['elder-b1'],
  },
];

export const SYNTHETIC_MEMBERS: FamilyMemberProfile[] = [
  {
    memberId: 'elder-a1',
    firebaseUid: 'uid-syn-elder-a1',
    familyId: 'fam-a-sharma',
    name: 'Dadaji Arvind Sharma',
    role: 'older_adult',
    assignedElderIds: ['elder-a1'],
    active: true,
    consentScopes: ['view_schedule'],
    phoneE164: '+919900000101',
    preferredLanguage: 'hi',
  },
  {
    memberId: 'elder-a2',
    firebaseUid: 'uid-syn-elder-a2',
    familyId: 'fam-a-sharma',
    name: 'Dadi Kavita Sharma',
    role: 'older_adult',
    assignedElderIds: ['elder-a2'],
    active: true,
    consentScopes: ['view_schedule'],
    phoneE164: '+919900000104',
    preferredLanguage: 'mr',
  },
  {
    memberId: 'cg-a1',
    firebaseUid: 'uid-syn-cg-a1',
    familyId: 'fam-a-sharma',
    name: 'Prajwalit Sharma',
    role: 'caregiver',
    assignedElderIds: ['elder-a1', 'elder-a2'],
    active: true,
    consentScopes: [
      'view_schedule',
      'manage_tasks',
      'view_medical_card',
      'edit_medical_card',
      'view_private_diary',
      'manage_stock',
      'export_backup',
    ],
    phoneE164: '+919900000102',
    preferredLanguage: 'en',
  },
  {
    memberId: 'cg-a2',
    firebaseUid: 'uid-syn-cg-a2',
    familyId: 'fam-a-sharma',
    name: 'Roshan Sharma',
    role: 'caregiver',
    assignedElderIds: ['elder-a1', 'elder-a2'],
    active: true,
    consentScopes: [
      'view_schedule',
      'manage_tasks',
      'view_medical_card',
      'manage_stock',
    ],
    phoneE164: '+919900000103',
    preferredLanguage: 'en',
  },
  {
    memberId: 'ct-a1',
    firebaseUid: 'uid-syn-ct-a1',
    familyId: 'fam-a-sharma',
    name: 'Suresh Verma (Caretaker)',
    role: 'caretaker',
    assignedElderIds: ['elder-a1'],
    active: true,
    consentScopes: ['view_schedule', 'manage_tasks'],
    phoneE164: '+919900000105',
    preferredLanguage: 'hi',
  },
  {
    memberId: 'elder-b1',
    firebaseUid: 'uid-syn-elder-b1',
    familyId: 'fam-b-deshmukh',
    name: 'Nani Sunita Deshmukh',
    role: 'older_adult',
    assignedElderIds: ['elder-b1'],
    active: true,
    consentScopes: ['view_schedule'],
    phoneE164: '+919900000201',
    preferredLanguage: 'mr',
  },
  {
    memberId: 'cg-b1',
    firebaseUid: 'uid-syn-cg-b1',
    familyId: 'fam-b-deshmukh',
    name: 'Ananya Deshmukh',
    role: 'caregiver',
    assignedElderIds: ['elder-b1'],
    active: true,
    consentScopes: [
      'view_schedule',
      'manage_tasks',
      'view_medical_card',
      'edit_medical_card',
      'view_private_diary',
      'manage_stock',
      'export_backup',
    ],
    phoneE164: '+919900000202',
    preferredLanguage: 'en',
  },
  {
    memberId: 'ct-b1',
    firebaseUid: 'uid-syn-ct-b1',
    familyId: 'fam-b-deshmukh',
    name: 'Kavita Kale (Caretaker)',
    role: 'caretaker',
    assignedElderIds: ['elder-b1'],
    active: true,
    consentScopes: ['view_schedule', 'manage_tasks'],
    phoneE164: '+919900000203',
    preferredLanguage: 'mr',
  },
];

export const TODAY_IST = '2026-12-27';

export function buildInitialAccessibilityProfiles(): Record<string, AccessibilityProfile> {
  return {
    'elder-a1': {
      elderId: 'elder-a1',
      receiveChannels: ['visual_large', 'spoken_tts'],
      sendChannels: ['large_touch', 'picture_board', 'voice_stt'],
      highContrast: false,
      largeText: true,
      reducedMotion: false,
      scanIntervalMs: 1800,
      repeatLockMs: 900,
      tactileDistinctionTested: false,
      practicedWithName: 'Prajwalit Sharma',
      practicedAtIso: `${TODAY_IST}T09:00:00+05:30`,
    },
    'elder-a2': {
      elderId: 'elder-a2',
      receiveChannels: ['tactile_cadence', 'screen_reader'],
      sendChannels: ['switch_scan', 'bluetooth_button'],
      highContrast: true,
      largeText: true,
      reducedMotion: true,
      scanIntervalMs: 2000,
      repeatLockMs: 1000,
      tactileDistinctionTested: true,
      practicedWithName: 'Roshan Sharma',
      practicedAtIso: `${TODAY_IST}T09:15:00+05:30`,
    },
    'elder-b1': {
      elderId: 'elder-b1',
      receiveChannels: ['visual_large'],
      sendChannels: ['large_touch', 'keyboard_only'],
      highContrast: false,
      largeText: true,
      reducedMotion: false,
      scanIntervalMs: 1800,
      repeatLockMs: 800,
      tactileDistinctionTested: false,
    },
  };
}

export function buildInitialTasks(): ExtTask[] {
  return [
    {
      taskId: 'ext-task-a1',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      title: 'Warm water & gentle morning stretch',
      description: 'Assist with glass of warm water and 10-minute seated shoulder stretch.',
      kind: 'routine',
      dueAtIso: `${TODAY_IST}T09:30:00+05:30`,
      ownerId: 'cg-a1',
      ownerName: 'Prajwalit Sharma',
      ownerRole: 'caregiver',
      createdById: 'cg-a1',
      status: 'open',
      version: 1,
      pendingHandover: null,
      lastSyncedAtIso: `${TODAY_IST}T08:45:00+05:30`,
      syncState: 'confirmed',
    },
    {
      taskId: 'ext-task-a2',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      title: 'Evening courtyard walk',
      description: 'Accompany Dadaji on flat courtyard path with walking stick.',
      kind: 'routine',
      dueAtIso: `${TODAY_IST}T17:30:00+05:30`,
      ownerId: 'ct-a1',
      ownerName: 'Suresh Verma (Caretaker)',
      ownerRole: 'caretaker',
      createdById: 'cg-a1',
      status: 'open',
      version: 1,
      pendingHandover: null,
      lastSyncedAtIso: `${TODAY_IST}T08:45:00+05:30`,
      syncState: 'confirmed',
    },
    {
      taskId: 'ext-task-a3',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a2',
      title: 'Physiotherapy clinic check-up',
      description: 'Scheduled mobility follow-up at Pali Clinic.',
      kind: 'appointment',
      dueAtIso: `${TODAY_IST}T19:00:00+05:30`,
      ownerId: 'cg-a2',
      ownerName: 'Roshan Sharma',
      ownerRole: 'caregiver',
      createdById: 'cg-a1',
      status: 'open',
      version: 1,
      pendingHandover: null,
      lastSyncedAtIso: `${TODAY_IST}T08:45:00+05:30`,
      syncState: 'confirmed',
    },
    {
      taskId: 'ext-task-b1',
      familyId: 'fam-b-deshmukh',
      elderId: 'elder-b1',
      title: 'Afternoon physiotherapy exercises (Family B)',
      description: 'Private Family B duty.',
      kind: 'routine',
      dueAtIso: `${TODAY_IST}T16:00:00+05:30`,
      ownerId: 'ct-b1',
      ownerName: 'Kavita Kale (Caretaker)',
      ownerRole: 'caretaker',
      createdById: 'cg-b1',
      status: 'open',
      version: 1,
      pendingHandover: null,
      lastSyncedAtIso: `${TODAY_IST}T08:30:00+05:30`,
      syncState: 'confirmed',
    },
  ];
}

export function buildInitialMedicines(): MedicineItem[] {
  return [
    {
      medicineId: 'med-a1-morning',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      name: 'Synthetic Vitamin D3 Supplement',
      doseLabel: '1 tablet after breakfast [SYNTHETIC]',
      slot: 'morning',
      scheduleVersion: 1,
      status: 'active',
      stockUnits: 12,
      unitLabel: 'tablets',
      lowStockThreshold: 4,
    },
    {
      medicineId: 'med-a1-evening',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      name: 'Synthetic Calcium Citrate',
      doseLabel: '1 tablet after dinner [SYNTHETIC]',
      slot: 'evening',
      scheduleVersion: 1,
      status: 'active',
      stockUnits: 3,
      unitLabel: 'tablets',
      lowStockThreshold: 4,
    },
    {
      medicineId: 'med-b1-morning',
      familyId: 'fam-b-deshmukh',
      elderId: 'elder-b1',
      name: 'Synthetic Joint Care Tablet (Family B)',
      doseLabel: '1 tablet with milk [SYNTHETIC]',
      slot: 'morning',
      scheduleVersion: 1,
      status: 'active',
      stockUnits: 10,
      unitLabel: 'tablets',
      lowStockThreshold: 3,
    },
  ];
}

export function buildInitialOccurrences(): DoseOccurrence[] {
  return [
    {
      occurrenceId: `med-a1-morning__${TODAY_IST}__morning__v1__Asia-Kolkata`,
      medicineId: 'med-a1-morning',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      localDate: TODAY_IST,
      slot: 'morning',
      scheduleVersion: 1,
      timeZone: 'Asia/Kolkata',
      status: 'scheduled',
      stockEffectApplied: false,
    },
    {
      occurrenceId: `med-a1-evening__${TODAY_IST}__evening__v1__Asia-Kolkata`,
      medicineId: 'med-a1-evening',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      localDate: TODAY_IST,
      slot: 'evening',
      scheduleVersion: 1,
      timeZone: 'Asia/Kolkata',
      status: 'scheduled',
      stockEffectApplied: false,
    },
    {
      occurrenceId: `med-b1-morning__${TODAY_IST}__morning__v1__Asia-Kolkata`,
      medicineId: 'med-b1-morning',
      familyId: 'fam-b-deshmukh',
      elderId: 'elder-b1',
      localDate: TODAY_IST,
      slot: 'morning',
      scheduleVersion: 1,
      timeZone: 'Asia/Kolkata',
      status: 'scheduled',
      stockEffectApplied: false,
    },
  ];
}

export function buildInitialCheckIns(): SafetyCheckIn[] {
  return [
    {
      checkInId: `chk-a1-${TODAY_IST}-morning`,
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      localDate: TODAY_IST,
      dueAtIso: `${TODAY_IST}T10:00:00+05:30`,
      status: 'scheduled',
    },
    {
      checkInId: `chk-b1-${TODAY_IST}-morning`,
      familyId: 'fam-b-deshmukh',
      elderId: 'elder-b1',
      localDate: TODAY_IST,
      dueAtIso: `${TODAY_IST}T10:00:00+05:30`,
      status: 'scheduled',
    },
  ];
}

export function buildInitialIncidents(): ExtEmergencyIncident[] {
  return [];
}

export function buildInitialHelpRequests(): HelpRequestRecord[] {
  return [];
}

export function buildInitialVitals(): VitalReading[] {
  return [
    {
      readingId: 'vit-a1-manual',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      recordedAtIso: `${TODAY_IST}T08:15:00+05:30`,
      bpSystolic: 124,
      bpDiastolic: 78,
      heartRateBpm: 72,
      spo2Percent: 98,
      deviceLabel: 'Manual Home Monitor',
      origin: 'manual',
      consented: true,
      stale: false,
    },
    {
      readingId: 'vit-a1-sim',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      recordedAtIso: `${TODAY_IST}T09:05:00+05:30`,
      bpSystolic: 158,
      bpDiastolic: 94,
      heartRateBpm: 112,
      spo2Percent: 91,
      deviceLabel: 'Sandbox Simulator [SIMULATED — NOT MEDICAL DATA]',
      origin: 'simulated',
      consented: false,
      stale: false,
    },
  ];
}

export function buildInitialDiaryNotes(): WellnessDiaryNote[] {
  return [
    {
      entryId: 'diary-a1',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      authorId: 'cg-a1',
      authorName: 'Prajwalit Sharma',
      mood: 'calm',
      note: 'Slept comfortably and enjoyed warm ginger tea [SYNTHETIC].',
      sharedWithFamily: true,
      recordedAtIso: `${TODAY_IST}T08:30:00+05:30`,
    },
    {
      entryId: 'diary-a2-private',
      familyId: 'fam-a-sharma',
      elderId: 'elder-a1',
      authorId: 'elder-a1',
      authorName: 'Dadaji Arvind Sharma',
      mood: 'tired',
      note: 'Personal private reflection — NOT shared to general feed or caretakers.',
      sharedWithFamily: false,
      recordedAtIso: `${TODAY_IST}T09:10:00+05:30`,
    },
  ];
}

export function buildInitialMedicalCards(): Record<string, EmergencyMedicalCard> {
  return {
    'elder-a1': {
      elderId: 'elder-a1',
      familyId: 'fam-a-sharma',
      fullName: 'Dadaji Arvind Sharma',
      bloodGroup: 'O+',
      allergies: 'Penicillin (synthetic fixture)',
      conditions: 'Mild osteoarthritis',
      emergencyContactName: 'Prajwalit Sharma',
      emergencyContactPhone: '+919900000102',
      sourceLabel: 'Household Caregiver Entry',
      lastReviewedIso: `${TODAY_IST}T08:00:00+05:30`,
      shareWithResponders: true,
    },
    'elder-b1': {
      elderId: 'elder-b1',
      familyId: 'fam-b-deshmukh',
      fullName: 'Nani Sunita Deshmukh',
      bloodGroup: 'B+',
      allergies: undefined,
      conditions: 'Synthetic Family B private condition',
      emergencyContactName: 'Ananya Deshmukh',
      emergencyContactPhone: '+919900000202',
      sourceLabel: 'Family B Private Card',
      lastReviewedIso: `${TODAY_IST}T08:00:00+05:30`,
      shareWithResponders: false,
    },
  };
}

export function buildInitialPassports(): Record<string, CommunicationPassport> {
  return {
    'elder-a1': {
      elderId: 'elder-a1',
      preferredLanguage: 'hi',
      howToApproach: 'Speak calmly from the front before touching shoulder; wait 4 seconds for reply.',
      yesSignal: 'Double tap right hand or nodding twice slowly.',
      noSignal: 'Single raised palm or looking toward caregiver.',
      interpreterName: 'Prajwalit Sharma (Son · Hindi/English)',
      fallbackPlanIfTechFails: 'Use laminated large-print card in bedside drawer.',
      revoked: false,
    },
  };
}

export function buildInitialSafetySignals(): HomeSafetySignal[] {
  return [
    {
      signalId: 'sig-bath-1',
      familyId: 'fam-a-sharma',
      roomLabel: 'Bedroom Bathroom Door (Non-camera contact sensor)',
      checkType: 'bathroom_dwell',
      status: 'ok',
      lastHeartbeatIso: `${TODAY_IST}T09:10:00+05:30`,
      hoursWindow: '06:00–22:00 IST',
      nonCameraOnly: true,
    },
    {
      signalId: 'sig-door-2',
      familyId: 'fam-a-sharma',
      roomLabel: 'Front Door Exit Chime',
      checkType: 'safe_zone_exit',
      status: 'unknown_stale',
      lastHeartbeatIso: `${TODAY_IST}T04:00:00+05:30`,
      hoursWindow: '22:00–06:00 IST',
      nonCameraOnly: true,
    },
  ];
}

export function buildInitialBluetoothDevices(): BluetoothAssistDevice[] {
  return [
    {
      deviceId: 'ble-bed-01',
      label: 'Bedside BLE Call Button [Emulator]',
      kind: 'bedside_button',
      pairedElderId: 'elder-a1',
      batteryPercent: 84,
      permissionState: 'granted',
      connected: true,
      lastEventIso: `${TODAY_IST}T08:50:00+05:30`,
      lastEventStale: false,
      duplicateCooldownMs: 2500,
      hasIndependentCellular: false,
    },
    {
      deviceId: 'ble-stick-02',
      label: 'Adapted Walking-Stick Trigger [Emulator]',
      kind: 'walking_stick',
      pairedElderId: undefined,
      batteryPercent: 18,
      permissionState: 'granted',
      connected: false,
      lastEventStale: true,
      duplicateCooldownMs: 2500,
      hasIndependentCellular: false,
    },
  ];
}

export function buildInitialOcrDrafts(): OcrPrescriptionDraft[] {
  return [
    {
      draftId: 'ocr-draft-1',
      medicineName: 'Vitamin D3 60000 IU (OCR Draft)',
      doseLabel: '1 capsule once weekly',
      confidencePercent: 78,
      uncertainFields: ['frequency (check weekly vs daily)', 'prescriber signature'],
      duplicateWarning: 'Matches active schedule Synthetic Vitamin D3 Supplement — human review required.',
      sourceFileName: 'synthetic-rx-sample.png',
      uploadedAtIso: `${TODAY_IST}T08:40:00+05:30`,
      reviewStatus: 'pending_human_review',
    },
  ];
}

export function buildInitialInvites(): FamilyInvitationCode[] {
  return [
    {
      code: 'SHARMA-JOIN-2026',
      familyId: 'fam-a-sharma',
      role: 'caregiver',
      expiresAtIso: '2026-12-28T23:59:59+05:30',
      status: 'active',
    },
    {
      code: 'SHARMA-ELDER-JOIN',
      familyId: 'fam-a-sharma',
      role: 'older_adult',
      expiresAtIso: '2026-12-28T23:59:59+05:30',
      status: 'active',
    },
    {
      code: 'EXPIRED-CODE-2025',
      familyId: 'fam-a-sharma',
      role: 'caregiver',
      expiresAtIso: '2025-12-20T00:00:00+05:30',
      status: 'expired',
    },
  ];
}

export const SYNTHETIC_NEARBY_PLACES: PlacesFacility[] = [
  {
    placeId: 'plc-hosp-1',
    name: 'Holy Family Community Hospital [SYNTHETIC]',
    category: 'hospital',
    distanceKm: 1.4,
    address: 'Hill Road, Bandra West, Mumbai',
    phone: '+91-22-0000-0101',
    openNow: true,
    source: 'offline_fallback',
  },
  {
    placeId: 'plc-clin-1',
    name: 'Pali Geriatric Care Clinic [SYNTHETIC]',
    category: 'clinic',
    distanceKm: 0.7,
    address: '16th Road, Bandra West, Mumbai',
    phone: '+91-22-0000-0102',
    openNow: true,
    source: 'offline_fallback',
  },
  {
    placeId: 'plc-pharm-1',
    name: '24x7 Asha Medical Pharmacy [SYNTHETIC]',
    category: 'pharmacy',
    distanceKm: 0.4,
    address: 'Turner Road, Bandra West, Mumbai',
    phone: '+91-22-0000-0103',
    openNow: true,
    source: 'offline_fallback',
  },
];
