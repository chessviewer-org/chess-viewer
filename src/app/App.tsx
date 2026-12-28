import { useEffect } from 'react';

import {
  navigateWithLoadedPage,
  useLoadedPath
} from '@/app/routes/loadedLocation';
import { RoutingProvider } from '@/lib/routing/hooks/useRouting';
import { useReducedMotionPreference } from '@/modules/appearance/hooks/useMotionPreferences';
import {
  useColorVision,
  useContrast
} from '@/modules/appearance/hooks/useVisualPreferences';

import { AppShell } from './AppShell';
import { useAppTheme } from './theme/hooks/useAppTheme';

const routing = { usePath: useLoadedPath, navigate: navigateWithLoadedPage };

export function App() {
  useAppTheme();
  useContrast();
  useColorVision();
  useReducedMotionPreference();

  useEffect(() => {
    document.documentElement.classList.add('app-ready');
  }, []);

  return (
    <RoutingProvider value={routing}>
      <AppShell />
    </RoutingProvider>
  );
}
