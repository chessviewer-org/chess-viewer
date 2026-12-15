import { useMemo, useState } from 'react';

import { useLocalStorage } from '@/shared/hooks/useLocalStorage';

export function useEngineControls<S extends object>(
  keys: { settings: string; enabled: string },
  defaults: S,
  normalize: (saved: S) => S
) {
  const [saved, setSaved] = useLocalStorage(keys.settings, defaults);
  const settings = useMemo(() => normalize(saved), [saved, normalize]);
  const [enabled, setEnabled] = useLocalStorage<boolean>(keys.enabled, true);
  const [restart, setRestart] = useState(0);

  return {
    settings,
    enabled,
    setEnabled,
    restart,
    change: <K extends keyof S>(key: K, value: S[K]) =>
      setSaved({ ...settings, [key]: value }),
    retry: () => {
      setEnabled(true);
      setRestart((n) => n + 1);
    }
  };
}
