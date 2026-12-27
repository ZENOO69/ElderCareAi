import * as React from 'react';
import { ArrowRightLeft, CheckCircle2, Clock, Lock, UserPlus, UserX, XCircle } from 'lucide-react';
import type {
  ExtEmergencyIncident,
  ExtTask,
  FamilyInvitationCode,
  FamilyMemberProfile,
  HelpRequestRecord,
} from '@ext/contracts/domain';

interface FamilyTodayScreenProps {
  actor: FamilyMemberProfile;
  elders: FamilyMemberProfile[];
  members: FamilyMemberProfile[];
  tasks: ExtTask[];
  helpRequests: HelpRequestRecord[];
  incidents: ExtEmergencyIncident[];
  invitations: FamilyInvitationCode[];
  onOfferHandover: (taskId: string, recipientId: string, expectedVersion: number) => void;
  onRespondHandover: (taskId: string, decision: 'accept' | 'decline', expectedVersion: number) => void;
  onCompleteTask: (taskId: string, expectedVersion: number) => void;
  onSimulateConflict: (task: ExtTask) => void;
  onRedeemInvite: (code: string, name: string, uid: string) => void;
  onSimulateInviteRace: (code: string) => void;
  onRevokeMember: (memberId: string) => void;
}

export function FamilyTodayScreen(props: FamilyTodayScreenProps) {
  const {
    actor,
    elders,
    members,
    tasks,
    helpRequests,
    incidents,
    invitations,
    onOfferHandover,
    onRespondHandover,
    onCompleteTask,
    onSimulateConflict,
    onRedeemInvite,
    onSimulateInviteRace,
    onRevokeMember,
  } = props;

  const [selectedElderId, setSelectedElderId] = React.useState<string>('all');
  const [ownerFilterId, setOwnerFilterId] = React.useState<string>('all');
  const [timeWindow, setTimeWindow] = React.useState<'all' | 'morning' | 'evening' | 'overdue'>('all');
  const [inviteCodeInput, setInviteCodeInput] = React.useState('SHARMA-JOIN-2026');
  const [inviteNameInput, setInviteNameInput] = React.useState('Meera Relative');
  const [handoverRecipients, setHandoverRecipients] = React.useState<Record<string, string>>({});

  const isCaretaker = actor.role === 'caretaker';
  const eligibleCareTeam = members.filter((m) => m.active && m.role !== 'older_adult');

  const filteredTasks = tasks.filter((t) => {
    if (selectedElderId !== 'all' && t.elderId !== selectedElderId) return false;
    if (ownerFilterId !== 'all' && t.ownerId !== ownerFilterId) return false;
    const hour = Number(t.dueAtIso.slice(11, 13));
    if (timeWindow === 'morning' && hour >= 12) return false;
    if (timeWindow === 'evening' && hour < 12) return false;
    if (timeWindow === 'overdue' && t.status !== 'open') return false;
    return true;
  });

  const activeIncident = incidents[0] ?? null;

  return (
    <section aria-labelledby="ext-famtoday-heading" className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 id="ext-famtoday-heading" className="text-2xl font-extrabold text-[var(--ext-text-navy)]">
              Family Today · Care &amp; Handover Coordination
            </h1>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              Signed in as <strong>{actor.name}</strong> ({actor.role}). Original owner remains responsible until recipient explicitly accepts.
            </p>
          </div>
          <span className="rounded-lg bg-[var(--ext-surface-muted)] px-3 py-1.5 text-xs font-bold text-[var(--ext-text-navy)]">
            Last Confirmed Sync: {tasks[0]?.lastSyncedAtIso.slice(11, 16) ?? '09:00'} IST
          </span>
        </div>

        {isCaretaker && (
          <div role="note" className="flex items-start gap-2 rounded-xl border border-[var(--ext-brand-teal)] bg-[var(--ext-brand-soft)] p-3 text-sm font-semibold text-[var(--ext-text-navy)]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>
              Scoped Caretaker View Active: Showing only your authorized task assignments and handover controls. Full medical records, vitals summaries, and private wellness notes remain restricted.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="flt-elder" className="block text-xs font-bold uppercase text-[var(--ext-text-secondary)]">
              Selected Elder
            </label>
            <select
              id="flt-elder"
              value={selectedElderId}
              onChange={(e) => setSelectedElderId(e.target.value)}
              className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
            >
              <option value="all">All Permitted Elders</option>
              {elders.map((e) => (
                <option key={e.memberId} value={e.memberId}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="flt-member" className="block text-xs font-bold uppercase text-[var(--ext-text-secondary)]">
              Family Member Filter
            </label>
            <select
              id="flt-member"
              value={ownerFilterId}
              onChange={(e) => setOwnerFilterId(e.target.value)}
              className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
            >
              <option value="all">All Members</option>
              {eligibleCareTeam.map((m) => (
                <option key={m.memberId} value={m.memberId}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="flt-time" className="block text-xs font-bold uppercase text-[var(--ext-text-secondary)]">
              Time Window
            </label>
            <select
              id="flt-time"
              value={timeWindow}
              onChange={(e) => setTimeWindow(e.target.value as typeof timeWindow)}
              className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
            >
              <option value="all">All Today</option>
              <option value="morning">Morning (Before 12:00 IST)</option>
              <option value="evening">Afternoon / Evening</option>
              <option value="overdue">Open / Overdue Watch</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-4 space-y-2">
          <h2 className="text-base font-extrabold text-[var(--ext-text-navy)]">
            Open Help Requests ({helpRequests.length})
          </h2>
          {helpRequests.length === 0 ? (
            <p className="text-sm text-[var(--ext-text-secondary)]">No open communication board requests.</p>
          ) : (
            <ul className="space-y-2">
              {helpRequests.slice(0, 4).map((req) => (
                <li key={req.requestId} className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-3 text-sm">
                  <p className="font-bold text-[var(--ext-text-navy)]">
                    {req.elderName}: {req.correctedMessage ?? req.message}
                  </p>
                  <p className="text-xs text-[var(--ext-text-secondary)]">
                    To {req.recipientName} · Status: {req.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-4 space-y-2">
          <h2 className="text-base font-extrabold text-[var(--ext-text-navy)]">
            Active Arrival &amp; Response Status
          </h2>
          {activeIncident ? (
            <div className="text-sm space-y-1">
              <p className="font-bold text-[var(--ext-emergency-red)]">
                {activeIncident.status} — {activeIncident.elderName}
              </p>
              <p className="text-[var(--ext-text-secondary)]">
                Responders: {activeIncident.responders.length === 0 ? 'Waiting for confirmation' : activeIncident.responders.map((r) => `${r.responderName} (${r.commitment} / ${r.arrivalStatus})`).join('; ')}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[var(--ext-text-secondary)]">No active emergency dispatches right now.</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
        <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
          Authorized Duties &amp; Two-Way Handover ({filteredTasks.length})
        </h2>
        <ul className="space-y-3">
          {filteredTasks.map((task) => {
            const isOwner = task.ownerId === actor.memberId;
            const isRecipient = task.pendingHandover?.recipientId === actor.memberId;
            const defaultTarget =
              handoverRecipients[task.taskId] ??
              eligibleCareTeam.find((m) => m.memberId !== task.ownerId)?.memberId ??
              '';

            return (
              <li key={task.taskId} className="rounded-xl border-2 border-[var(--ext-border)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-extrabold text-[var(--ext-text-navy)]">{task.title}</p>
                    <p className="text-sm text-[var(--ext-text-secondary)]">
                      Owner: <strong>{task.ownerName}</strong> · v{task.version} · Due {task.dueAtIso.slice(11, 16)} IST · Status:{' '}
                      <strong>{task.status.toUpperCase()}</strong>
                    </p>
                  </div>
                  {task.pendingHandover && (
                    <span className="rounded-lg bg-[var(--ext-warning-soft)] px-3 py-1 text-xs font-bold text-[var(--ext-warning-amber)]">
                      Handover pending → {task.pendingHandover.recipientName} (Owner stays {task.ownerName})
                    </span>
                  )}
                </div>

                {task.status === 'open' && actor.role !== 'older_adult' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {isOwner && !task.pendingHandover && (
                      <>
                        <label htmlFor={`handoff-${task.taskId}`} className="sr-only">
                          Handover recipient for {task.title}
                        </label>
                        <select
                          id={`handoff-${task.taskId}`}
                          value={defaultTarget}
                          onChange={(e) =>
                            setHandoverRecipients((prev) => ({ ...prev, [task.taskId]: e.target.value }))
                          }
                          className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
                        >
                          {eligibleCareTeam
                            .filter((m) => m.memberId !== task.ownerId)
                            .map((m) => (
                              <option key={m.memberId} value={m.memberId}>
                                {m.name}
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onOfferHandover(task.taskId, defaultTarget, task.version)}
                          className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-3.5 py-2 text-sm font-bold text-white cursor-pointer"
                        >
                          <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                          <span>Offer Handover</span>
                        </button>
                      </>
                    )}

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onCompleteTask(task.taskId, task.version)}
                        className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-3.5 py-2 text-sm font-bold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Mark Complete</span>
                      </button>
                    )}

                    {isRecipient && (
                      <>
                        <button
                          type="button"
                          onClick={() => onRespondHandover(task.taskId, 'accept', task.version)}
                          className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-4 py-2 text-sm font-bold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Accept Handover</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondHandover(task.taskId, 'decline', task.version)}
                          className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-emergency-red)] bg-white px-4 py-2 text-sm font-bold text-[var(--ext-emergency-red)] cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Decline Handover</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onSimulateConflict(task)}
                      className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 py-2 text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer"
                    >
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      <span>Test Stale 409</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {actor.role === 'caregiver' && (
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--ext-text-navy)]">
            02 · Family Care Circle: Single-Use Expiring Invite Codes &amp; Access Revocation
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="inv-code" className="block text-xs font-bold">
                Expiring Invite Code
              </label>
              <select
                id="inv-code"
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value)}
                className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm font-semibold"
              >
                {invitations.map((inv) => (
                  <option key={inv.code} value={inv.code}>
                    {inv.code} ({inv.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-member-name" className="block text-xs font-bold">
                Joining Member Name
              </label>
              <input
                id="inv-member-name"
                value={inviteNameInput}
                onChange={(e) => setInviteNameInput(e.target.value)}
                className="ext-touch-target mt-1 w-full rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                onClick={() => onRedeemInvite(inviteCodeInput, inviteNameInput, `uid-${Date.now()}`)}
                className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-3.5 py-2 text-sm font-bold text-white cursor-pointer"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Redeem Code</span>
              </button>
              <button
                type="button"
                onClick={() => onSimulateInviteRace(inviteCodeInput)}
                className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3 py-2 text-xs font-bold text-[var(--ext-text-navy)] cursor-pointer"
              >
                Test 2-Device Invite Race
              </button>
            </div>
          </div>

          <ul className="divide-y divide-[var(--ext-border)]">
            {members.map((m) => (
              <li key={m.memberId} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  <strong>{m.name}</strong> ({m.role}) — {m.active ? 'Active' : 'Revoked'}
                </span>
                {m.active && m.memberId !== actor.memberId && (
                  <button
                    type="button"
                    onClick={() => onRevokeMember(m.memberId)}
                    className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border border-[var(--ext-emergency-red)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ext-emergency-red)] cursor-pointer"
                  >
                    <UserX className="h-4 w-4" aria-hidden="true" />
                    <span>Revoke Access</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
