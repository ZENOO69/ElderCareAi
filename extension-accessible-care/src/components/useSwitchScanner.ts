import * as React from 'react';

export interface ScanTarget {
  id: string;
  label: string;
  onActivate: () => void;
}

export interface SwitchScannerContextValue {
  enabled: boolean;
  activeId: string | null;
  registerTarget: (target: ScanTarget) => () => void;
  stepNext: () => void;
  activateCurrent: () => void;
}

export const SwitchScannerContext = React.createContext<SwitchScannerContextValue>({
  enabled: false,
  activeId: null,
  registerTarget: () => () => undefined,
  stepNext: () => undefined,
  activateCurrent: () => undefined,
});

export function useSwitchScanner() {
  return React.useContext(SwitchScannerContext);
}

export function useSwitchScanItem(id: string, label: string, onActivate: () => void) {
  const { enabled, activeId, registerTarget } = useSwitchScanner();
  const callbackRef = React.useRef(onActivate);

  React.useEffect(() => {
    callbackRef.current = onActivate;
  }, [onActivate]);

  React.useEffect(() => {
    return registerTarget({
      id,
      label,
      onActivate: () => callbackRef.current(),
    });
  }, [id, label, registerTarget]);

  return enabled && activeId === id;
}
