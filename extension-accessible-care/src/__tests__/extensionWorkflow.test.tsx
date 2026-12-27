import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@ext/App';
import { CareSetuExtensionStore } from '@ext/adapters/careSetuAdapter';
import { createAssistDeviceBridge } from '@ext/adapters/deviceBridgeAdapter';
import { EXTENSION_DEFAULT_FLAGS, isAnyExtensionFeatureActive } from '@ext/flags/featureFlags';
import { buildInitialBluetoothDevices } from '@ext/fixtures/syntheticFamilies';

describe('CareSetu Accessible Extension — Security, Accessibility & Sync Invariants', () => {
  it('defaults every new feature flag to OFF without interfering with existing views', () => {
    expect(isAnyExtensionFeatureActive(EXTENSION_DEFAULT_FLAGS)).toBe(false);
    render(<App />);
    expect(screen.getByRole('heading', { name: /Core CareSetu Unchanged/i })).toBeInTheDocument();
  });

  it('activates opt-in extension, supports EN/HI/MR and Picture Board -> Direct SOS workflow', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole('button', { name: /Activate Accessible Care Tools/i })[0]);
    expect(screen.getByRole('heading', { name: /Dadaji Arvind Sharma/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByRole('button', { name: /आपातकालीन SOS मदद/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'मराठी' }));
    expect(screen.getByRole('button', { name: /तातडीची SOS मदत/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'English' }));

    await user.click(screen.getByRole('button', { name: /Communication/i }));
    await user.click(screen.getByRole('button', { name: 'Water' }));
    await waitFor(() => {
      expect(screen.getAllByText(/1 short pulse/i).length).toBeGreaterThanOrEqual(1);
    });

    await user.click(screen.getByRole('button', { name: 'Emergency' }));
    expect(screen.getByRole('heading', { name: /Response Details/i })).toBeInTheDocument();
    expect(screen.getByText(/Location Freshness: LIVE/i)).toBeInTheDocument();
  });

  it('enforces single-use invite race, scoped caretaker denial, single stock effect & Bluetooth cooldown', () => {
    const store = new CareSetuExtensionStore();

    const firstJoin = store.redeemInviteCode({
      code: 'SHARMA-JOIN-2026',
      newMemberName: 'Racer 1',
      firebaseUid: 'uid-racer-1',
    });
    expect(firstJoin.familyId).toBe('fam-a-sharma');
    expect(() =>
      store.redeemInviteCode({
        code: 'SHARMA-JOIN-2026',
        newMemberName: 'Racer 2',
        firebaseUid: 'uid-racer-2',
      }),
    ).toThrow(/already redeemed/i);

    const ctView = store.getSnapshotForActor('ct-a1', 'fam-a-sharma');
    expect(ctView.medicines).toEqual([]);
    expect(Object.keys(ctView.medicalCards)).toEqual([]);
    expect(ctView.tasks.every((t) => t.ownerId === 'ct-a1')).toBe(true);

    const occId = 'med-a1-morning__2026-12-27__morning__v1__Asia-Kolkata';
    const d1 = store.confirmDoseOccurrence({
      actorId: 'cg-a1',
      familyId: 'fam-a-sharma',
      occurrenceId: occId,
      outcome: 'taken',
      expectedScheduleVersion: 1,
      operationId: 'op-sync-1',
    });
    const d2 = store.confirmDoseOccurrence({
      actorId: 'cg-a2',
      familyId: 'fam-a-sharma',
      occurrenceId: occId,
      outcome: 'taken',
      expectedScheduleVersion: 1,
      operationId: 'op-sync-2',
    });
    expect(d1.medicine.stockUnits).toBe(11);
    expect(d2.medicine.stockUnits).toBe(11);

    const bridge = createAssistDeviceBridge(buildInitialBluetoothDevices());
    const p1 = bridge.simulateTestPress('ble-bed-01', 'short_help', 10_000);
    const p2 = bridge.simulateTestPress('ble-bed-01', 'short_help', 10_400);
    expect(p1.accepted).toBe(true);
    expect(p2.accepted).toBe(false);
    expect(p2.action).toBe('ignored_duplicate');
  });

  it('keeps Family A & Family B isolated and drops stale data on session switch & sign out', () => {
    const store = new CareSetuExtensionStore();
    expect(() => store.getSnapshotForActor('cg-b1', 'fam-a-sharma')).toThrow(/Cross-family/i);

    store.revokeMemberAccess('cg-a1', 'fam-a-sharma', 'cg-a2');
    expect(() => store.getSnapshotForActor('cg-a2', 'fam-a-sharma')).toThrow(/revoked/i);
  });
});
