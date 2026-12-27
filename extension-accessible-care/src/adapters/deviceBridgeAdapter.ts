import type { BluetoothAssistDevice } from '@ext/contracts/domain';

export interface AssistDevicePressResult {
  accepted: boolean;
  action: 'trigger_help' | 'trigger_sos' | 'ignored_duplicate' | 'ignored_stale' | 'blocked_permission';
  reason: string;
  device: BluetoothAssistDevice;
}

export interface AssistDeviceBridge {
  pairDevice(deviceId: string, elderId: string): BluetoothAssistDevice;
  unpairDevice(deviceId: string): BluetoothAssistDevice;
  setConnection(deviceId: string, connected: boolean): BluetoothAssistDevice;
  setPermission(deviceId: string, permission: 'granted' | 'denied'): BluetoothAssistDevice;
  simulateTestPress(
    deviceId: string,
    kind: 'short_help' | 'long_sos',
    nowMs: number,
  ): AssistDevicePressResult;
}

export function createAssistDeviceBridge(
  initialDevices: BluetoothAssistDevice[],
): AssistDeviceBridge {
  const devices = new Map<string, BluetoothAssistDevice>(
    initialDevices.map((d) => [d.deviceId, { ...d }]),
  );
  const lastPressAtMs = new Map<string, number>();

  const requireDevice = (id: string): BluetoothAssistDevice => {
    const dev = devices.get(id);
    if (!dev) {
      throw new Error(`Unknown assistive device: ${id}`);
    }
    return dev;
  };

  return {
    pairDevice(deviceId: string, elderId: string): BluetoothAssistDevice {
      const dev = requireDevice(deviceId);
      const updated: BluetoothAssistDevice = {
        ...dev,
        pairedElderId: elderId,
        connected: dev.permissionState === 'granted',
        lastEventStale: false,
      };
      devices.set(deviceId, updated);
      return updated;
    },

    unpairDevice(deviceId: string): BluetoothAssistDevice {
      const dev = requireDevice(deviceId);
      const updated: BluetoothAssistDevice = {
        ...dev,
        pairedElderId: undefined,
        connected: false,
      };
      devices.set(deviceId, updated);
      return updated;
    },

    setConnection(deviceId: string, connected: boolean): BluetoothAssistDevice {
      const dev = requireDevice(deviceId);
      const updated: BluetoothAssistDevice = {
        ...dev,
        connected: dev.permissionState === 'granted' ? connected : false,
      };
      devices.set(deviceId, updated);
      return updated;
    },

    setPermission(deviceId: string, permission: 'granted' | 'denied'): BluetoothAssistDevice {
      const dev = requireDevice(deviceId);
      const updated: BluetoothAssistDevice = {
        ...dev,
        permissionState: permission,
        connected: permission === 'denied' ? false : dev.connected,
      };
      devices.set(deviceId, updated);
      return updated;
    },

    simulateTestPress(
      deviceId: string,
      kind: 'short_help' | 'long_sos',
      nowMs: number,
    ): AssistDevicePressResult {
      const dev = requireDevice(deviceId);
      if (dev.permissionState === 'denied') {
        return {
          accepted: false,
          action: 'blocked_permission',
          reason: 'Bluetooth / nearby devices permission denied — use on-screen button or direct phone call.',
          device: dev,
        };
      }
      if (!dev.pairedElderId || !dev.connected) {
        return {
          accepted: false,
          action: 'ignored_stale',
          reason:
            'Button disconnected or unpaired. Paired Bluetooth trigger has no independent cellular modem when phone is away.',
          device: dev,
        };
      }
      const prevMs = lastPressAtMs.get(deviceId) ?? 0;
      if (prevMs > 0 && nowMs - prevMs < dev.duplicateCooldownMs) {
        return {
          accepted: false,
          action: 'ignored_duplicate',
          reason: `Duplicate press ignored inside ${dev.duplicateCooldownMs} ms tremor guard.`,
          device: dev,
        };
      }

      lastPressAtMs.set(deviceId, nowMs);
      const updated: BluetoothAssistDevice = {
        ...dev,
        lastEventIso: new Date(nowMs).toISOString(),
        lastEventStale: false,
      };
      devices.set(deviceId, updated);
      return {
        accepted: true,
        action: kind === 'long_sos' ? 'trigger_sos' : 'trigger_help',
        reason:
          kind === 'long_sos'
            ? 'Paired assistive trigger initiated urgent SOS alert.'
            : 'Paired assistive trigger sent routine help request.',
        device: updated,
      };
    },
  };
}
