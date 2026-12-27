export interface ExtensionFeatureFlags {
  extensionEnabled: boolean;
  myDayAccessible: boolean;
  familyTodayScoped: boolean;
  communicationBoard: boolean;
  accessibilityPractice: boolean;
  responseDetailsTimeline: boolean;
  careRecordsAndDevices: boolean;
  tactileCadenceFeedback: boolean;
  switchScanning: boolean;
  voiceOnboarding: boolean;
  twoEldersRoomBinding: boolean;
  bluetoothButtonAdapter: boolean;
  homeSafetyChecks: boolean;
  prescriptionOcrDrafts: boolean;
  communicationPassport: boolean;
  caregiverWellbeing: boolean;
  scamProtection: boolean;
  wearablesLedger: boolean;
  aes256EncryptedBackup: boolean;
  placesSearchAdapter: boolean;
  medicationStockLedger: boolean;
}

export const EXTENSION_DEFAULT_FLAGS: ExtensionFeatureFlags = {
  extensionEnabled: false,
  myDayAccessible: false,
  familyTodayScoped: false,
  communicationBoard: false,
  accessibilityPractice: false,
  responseDetailsTimeline: false,
  careRecordsAndDevices: false,
  tactileCadenceFeedback: false,
  switchScanning: false,
  voiceOnboarding: false,
  twoEldersRoomBinding: false,
  bluetoothButtonAdapter: false,
  homeSafetyChecks: false,
  prescriptionOcrDrafts: false,
  communicationPassport: false,
  caregiverWellbeing: false,
  scamProtection: false,
  wearablesLedger: false,
  aes256EncryptedBackup: false,
  placesSearchAdapter: false,
  medicationStockLedger: false,
};

export const EXTENSION_ALL_OPT_IN_FLAGS: ExtensionFeatureFlags = {
  extensionEnabled: true,
  myDayAccessible: true,
  familyTodayScoped: true,
  communicationBoard: true,
  accessibilityPractice: true,
  responseDetailsTimeline: true,
  careRecordsAndDevices: true,
  tactileCadenceFeedback: true,
  switchScanning: true,
  voiceOnboarding: true,
  twoEldersRoomBinding: true,
  bluetoothButtonAdapter: true,
  homeSafetyChecks: true,
  prescriptionOcrDrafts: true,
  communicationPassport: true,
  caregiverWellbeing: true,
  scamProtection: true,
  wearablesLedger: true,
  aes256EncryptedBackup: true,
  placesSearchAdapter: true,
  medicationStockLedger: true,
};

const STORAGE_KEY = 'caresetu_ext_flags_v1';

export function loadExtensionFlags(): ExtensionFeatureFlags {
  if (typeof window === 'undefined') {
    return { ...EXTENSION_DEFAULT_FLAGS };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EXTENSION_DEFAULT_FLAGS };
    const parsed = JSON.parse(raw) as Partial<ExtensionFeatureFlags>;
    return { ...EXTENSION_DEFAULT_FLAGS, ...parsed };
  } catch {
    return { ...EXTENSION_DEFAULT_FLAGS };
  }
}

export function saveExtensionFlags(flags: ExtensionFeatureFlags): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(flags));
}

export function resetExtensionFlagsOff(): ExtensionFeatureFlags {
  const clean = { ...EXTENSION_DEFAULT_FLAGS };
  saveExtensionFlags(clean);
  return clean;
}

export function isAnyExtensionFeatureActive(flags: ExtensionFeatureFlags): boolean {
  if (!flags.extensionEnabled) return false;
  return Object.entries(flags).some(([k, v]) => k !== 'extensionEnabled' && v === true);
}
