import * as React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import type { ExtEmergencyIncident, FamilyMemberProfile, PlacesFacility } from '@ext/contracts/domain';

interface ResponseDetailsScreenProps {
  actor: FamilyMemberProfile;
  incidents: ExtEmergencyIncident[];
  offline: boolean;
  onTriggerPracticeSos: (source: ExtEmergencyIncident['source'], locationStatus?: ExtEmergencyIncident['locationStatus']) => void;
  onResponderAction: (
    incidentId: string,
    action: 'seen' | 'acknowledge' | 'i_am_coming' | 'arrived_reported' | 'missed_arrival' | 'resolve',
  ) => void;
  onSearchPlaces: (mode: 'ok' | 'denied_location' | 'quota_exceeded' | 'disabled_api') => {
    facilities: PlacesFacility[];
    errorNote?: string;
  };
}

export function ResponseDetailsScreen(props: ResponseDetailsScreenProps) {
  const { actor, incidents, offline, onTriggerPracticeSos, onResponderAction, onSearchPlaces } = props;
  const incident = incidents[0] ?? null;

  const [placesMode, setPlacesMode] = React.useState<'ok' | 'denied_location' | 'quota_exceeded' | 'disabled_api'>('ok');
  const [placesResult, setPlacesResult] = React.useState(() => onSearchPlaces('ok'));
  const [fallBranchNote, setFallBranchNote] = React.useState<string>(
    'Android Foreground Fall Protection (09): Keeps 10-second spoken safe/help/no-response window unchanged. A phone drop alone stays classified as a device drop, NOT a confirmed human fall.',
  );

  const runPlacesQuery = (mode: typeof placesMode) => {
    setPlacesMode(mode);
    setPlacesResult(onSearchPlaces(mode));
  };

  const minimalSmsBody = incident
    ? encodeURIComponent(
        `CareSetu HELP: ${incident.elderName} needs assistance (${incident.reason}). Time: ${incident.createdAtIso.slice(11, 16)} IST.`,
      )
    : encodeURIComponent('CareSetu HELP: Family check needed.');

  return (
    <section aria-labelledby="ext-resp-heading" className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border-2 border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 id="ext-resp-heading" className="text-2xl font-extrabold text-[var(--ext-text-navy)]">
              Response Details · Emergency Timeline &amp; Places (V1, V2, V3)
            </h1>
            <p className="text-sm text-[var(--ext-text-secondary)]">
              Shows strictly what is known: delivery is NOT acceptance, Seen is NOT I Am Coming, and missed arrival reopens follow-up without deleting earlier responders.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onTriggerPracticeSos('manual_sos', 'LIVE')}
              className="ext-urgent-target rounded-xl border-2 border-[var(--ext-emergency-red)] bg-[var(--ext-emergency-red)] px-4 py-2 text-sm font-extrabold text-white cursor-pointer"
            >
              Start Practice Incident (Live GPS)
            </button>
            <button
              type="button"
              onClick={() => onTriggerPracticeSos('fall_confirmed', 'PERMISSION_DENIED')}
              className="ext-touch-target rounded-xl border-2 border-[var(--ext-border-strong)] bg-white px-4 py-2 text-sm font-bold text-[var(--ext-text-navy)] cursor-pointer"
            >
              Test Denied-GPS Incident
            </button>
          </div>
        </div>

        {offline && (
          <div role="alert" className="rounded-xl border-2 border-[var(--ext-emergency-red)] bg-red-50 p-4 space-y-2">
            <p className="font-extrabold text-[var(--ext-emergency-red)]">
              OFFLINE EMERGENCY FALLBACK: Remote server confirmation unconfirmed — local alarm preserved.
            </p>
            <p className="text-xs font-semibold text-[var(--ext-text-navy)]">
              Opening the user-initiated SMS composer does NOT auto-send messages; no automatic SMS runs without explicit backend carrier config.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="tel:112"
                className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-emergency-red)] bg-[var(--ext-emergency-red)] px-4 py-2 text-sm font-bold text-white"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Call 112 (Direct Dialer)</span>
              </a>
              <a
                href={`sms:?body=${minimalSmsBody}`}
                className="ext-touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ext-border-strong)] bg-white px-4 py-2 text-sm font-bold text-[var(--ext-text-navy)]"
              >
                <span>Open Prefilled Minimal SMS Composer</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {incident ? (
        <div className="rounded-2xl border-2 border-[var(--ext-emergency-red)] bg-[var(--ext-surface)] p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[var(--ext-emergency-red)] px-2.5 py-1 text-xs font-extrabold text-white">
                  {incident.status}
                </span>
                <span className="rounded-lg bg-[var(--ext-surface-muted)] px-2.5 py-1 text-xs font-bold">
                  {incident.isSimulated ? 'PRACTICE / SIMULATED' : 'LIVE INCIDENT'}
                </span>
                <span className="rounded-lg bg-[var(--ext-warning-soft)] px-2.5 py-1 text-xs font-bold text-[var(--ext-warning-amber)]">
                  Location Freshness: {incident.locationStatus}
                </span>
                {incident.followUpReopenedCount > 0 && (
                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-[var(--ext-warning-amber)]">
                    Follow-Up Reopened ({incident.followUpReopenedCount}x)
                  </span>
                )}
              </div>
              <h2 className="text-xl font-extrabold text-[var(--ext-text-navy)]">
                {incident.elderName} — {incident.reason}
              </h2>
              <p className="text-sm text-[var(--ext-text-secondary)]">
                Created: {incident.createdAtIso} ({incident.timeZone}) · Address / Coordinates:{' '}
                {incident.addressLabel ?? 'Unknown'}
                {typeof incident.latitude === 'number' && typeof incident.longitude === 'number'
                  ? ` (${incident.latitude.toFixed(5)}, ${incident.longitude.toFixed(5)}, ±${incident.accuracyMeters ?? 15}m)`
                  : ' (Viewer location is NEVER substituted for elder coordinates)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onResponderAction(incident.incidentId, 'seen')}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-border-strong)] bg-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              Mark Seen
            </button>
            <button
              type="button"
              onClick={() => onResponderAction(incident.incidentId, 'acknowledge')}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-brand-teal)] bg-white px-3.5 py-2 text-xs font-bold text-[var(--ext-brand-teal)] cursor-pointer"
            >
              Acknowledge
            </button>
            <button
              type="button"
              onClick={() => onResponderAction(incident.incidentId, 'i_am_coming')}
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>I Am Coming (ETA 10m)</span>
            </button>
            <button
              type="button"
              onClick={() => onResponderAction(incident.incidentId, 'arrived_reported')}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-soft)] px-3.5 py-2 text-xs font-bold text-[var(--ext-success-green)] cursor-pointer"
            >
              Report On-Site Arrival
            </button>
            <button
              type="button"
              onClick={() => onResponderAction(incident.incidentId, 'missed_arrival')}
              className="ext-touch-target rounded-lg border-2 border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] px-3.5 py-2 text-xs font-bold text-[var(--ext-warning-amber)] cursor-pointer"
            >
              Simulate Missed Arrival Deadline
            </button>
            {actor.role === 'caregiver' && (
              <button
                type="button"
                onClick={() => onResponderAction(incident.incidentId, 'resolve')}
                className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-success-green)] bg-[var(--ext-success-green)] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mark Safe &amp; Resolve</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-4">
              <h3 className="text-sm font-extrabold uppercase text-[var(--ext-text-navy)]">
                Per-Responder Commitments &amp; Lead Policy
              </h3>
              {incident.responders.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--ext-text-secondary)]">No caregiver commitments recorded yet.</p>
              ) : (
                <ul className="mt-2 space-y-2 text-sm">
                  {incident.responders.map((r) => (
                    <li key={r.responderId} className="rounded-lg border border-[var(--ext-border)] bg-white p-2.5">
                      <span className="font-bold">{r.responderName}</span>{' '}
                      {r.isLead && <span className="font-bold text-[var(--ext-brand-teal)]">[Lead]</span>} ·{' '}
                      Commitment: <strong>{r.commitment}</strong> · Arrival: <strong>{r.arrivalStatus}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold uppercase text-[var(--ext-text-navy)]">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>Immutable Incident Timeline</span>
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {incident.timeline.map((item, idx) => (
                  <li key={`${idx}-${item.text.slice(0, 10)}`}>
                    <span className="font-mono text-xs text-[var(--ext-text-secondary)]">{item.tsIso.slice(11, 16)} IST</span> ·{' '}
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--ext-border)] bg-[var(--ext-surface)] p-5 text-sm text-[var(--ext-text-secondary)]">
          No practice incident active yet. Press "Start Practice Incident (Live GPS)" above to exercise V1–V3 transitions.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <Building2 className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>V2 · Nearby Hospitals, Clinics &amp; Pharmacies (Places Adapter)</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['ok', 'Healthy Places'],
                ['denied_location', 'Denied GPS'],
                ['quota_exceeded', 'Quota 429'],
                ['disabled_api', 'Disabled API'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={placesMode === m}
                onClick={() => runPlacesQuery(m)}
                className={`ext-touch-target rounded-lg border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  placesMode === m
                    ? 'border-[var(--ext-brand-teal)] bg-[var(--ext-brand-teal)] text-white'
                    : 'border-[var(--ext-border-strong)] bg-white text-[var(--ext-text-navy)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {placesResult.errorNote && (
            <p role="alert" className="rounded-lg border border-[var(--ext-warning-amber)] bg-[var(--ext-warning-soft)] p-3 text-sm font-semibold text-[var(--ext-warning-amber)]">
              <AlertTriangle className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
              {placesResult.errorNote}
            </p>
          )}

          <ul className="space-y-2">
            {placesResult.facilities.map((fac) => (
              <li key={fac.placeId} className="rounded-xl border border-[var(--ext-border)] p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[var(--ext-text-navy)]">{fac.name}</span>
                  <span className="rounded bg-[var(--ext-surface-muted)] px-2 py-0.5 text-xs font-bold uppercase">
                    {fac.category} · {fac.distanceKm} km
                  </span>
                </div>
                <p className="text-xs text-[var(--ext-text-secondary)]">
                  <MapPin className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  {fac.address} · Source: {fac.source}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--ext-border-strong)] bg-[var(--ext-surface)] p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--ext-text-navy)]">
            <Smartphone className="h-5 w-5 text-[var(--ext-brand-teal)]" aria-hidden="true" />
            <span>09 / V1 · Fall Protection &amp; Background Delivery Honest Boundaries</span>
          </h2>
          <p className="rounded-xl border border-[var(--ext-border)] bg-[var(--ext-surface-muted)] p-3 text-sm font-semibold">
            {fallBranchNote}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setFallBranchNote(
                  'Phone-drop simulation classified safely as PHONE_DROP (accelerometer free-fall + zero posture inversion) — no false SOS fired.',
                )
              }
              className="ext-touch-target rounded-lg border border-[var(--ext-border-strong)] bg-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              Simulate False Phone Drop
            </button>
            <button
              type="button"
              onClick={() =>
                setFallBranchNote(
                  '10-second spoken fall prompt active -> Unconfirmed -> Escalating to SOS workflow! (Timer kept unchanged.)',
                )
              }
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--ext-emergency-red)] bg-white px-3.5 py-2 text-xs font-bold text-[var(--ext-emergency-red)] cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Test 10s Fall No-Response</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setFallBranchNote(
                  'Browser Check Honesty: Locked-screen Android Doze, background motion sensors, and native Bluetooth buttons require real Android hardware (BLOCKED until android/ project is supplied).',
                )
              }
              className="ext-touch-target inline-flex items-center gap-1.5 rounded-lg border border-[var(--ext-border-strong)] bg-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Show Browser Limits</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
