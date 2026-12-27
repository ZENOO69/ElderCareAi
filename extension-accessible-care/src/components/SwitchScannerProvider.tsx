import * as React from 'react';
import {
  SwitchScannerContext,
  type ScanTarget,
  type SwitchScannerContextValue,
} from '@ext/components/useSwitchScanner';

export function SwitchScannerProvider({
  enabled,
  intervalMs,
  repeatLockMs,
  onStatusAnnouncement,
  children,
}: {
  enabled: boolean;
  intervalMs: number;
  repeatLockMs: number;
  onStatusAnnouncement?: (text: string) => void;
  children: React.ReactNode;
}) {
  const [targets, setTargets] = React.useState<ScanTarget[]>([]);
  const [cursor, setCursor] = React.useState(0);
  const lastActivateMsRef = React.useRef(0);

  const registerTarget = React.useCallback((target: ScanTarget) => {
    setTargets((prev) => {
      const next = prev.filter((item) => item.id !== target.id);
      next.push(target);
      return next;
    });
    return () => {
      setTargets((prev) => prev.filter((item) => item.id !== target.id));
    };
  }, []);

  const boundedCursor = targets.length > 0 ? cursor % targets.length : 0;
  const activeTarget = enabled && targets.length > 0 ? targets[boundedCursor] : null;

  const stepNext = React.useCallback(() => {
    if (targets.length === 0) return;
    setCursor((prev) => {
      const nextIdx = (prev + 1) % targets.length;
      const nextItem = targets[nextIdx];
      if (nextItem) {
        onStatusAnnouncement?.(`Scanner highlight: ${nextItem.label}`);
      }
      return nextIdx;
    });
  }, [onStatusAnnouncement, targets]);

  const activateCurrent = React.useCallback(() => {
    if (!activeTarget) return;
    const now = Date.now();
    if (now - lastActivateMsRef.current < repeatLockMs) {
      onStatusAnnouncement?.(`Duplicate tap ignored (${repeatLockMs} ms tremor guard)`);
      return;
    }
    lastActivateMsRef.current = now;
    activeTarget.onActivate();
    onStatusAnnouncement?.(`Activated: ${activeTarget.label}`);
  }, [activeTarget, onStatusAnnouncement, repeatLockMs]);

  React.useEffect(() => {
    if (!enabled || targets.length === 0) return undefined;
    const timer = window.setInterval(() => {
      setCursor((prev) => (prev + 1) % targets.length);
    }, Math.max(900, intervalMs));
    return () => window.clearInterval(timer);
  }, [enabled, intervalMs, targets.length]);

  React.useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F8') {
        event.preventDefault();
        stepNext();
      } else if (event.key === 'F9') {
        event.preventDefault();
        activateCurrent();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activateCurrent, enabled, stepNext]);

  const value = React.useMemo<SwitchScannerContextValue>(
    () => ({
      enabled,
      activeId: activeTarget?.id ?? null,
      registerTarget,
      stepNext,
      activateCurrent,
    }),
    [activateCurrent, activeTarget?.id, enabled, registerTarget, stepNext],
  );

  return <SwitchScannerContext.Provider value={value}>{children}</SwitchScannerContext.Provider>;
}
