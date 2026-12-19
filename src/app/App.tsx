import { useEffect } from 'react';
import { Router } from 'wouter';

import {
  navigateWithLoadedPage,
  useLoadedLocation
} from '@/app/routes/loadedLocation';
import { useReducedMotionPreference } from '@/modules/appearance/hooks/useMotionPreferences';
import {
  useColorVision,
  useContrast
} from '@/modules/appearance/hooks/useVisualPreferences';

import { AppShell } from './AppShell';
import { useAppTheme } from './theme/hooks/useAppTheme';

export function App() {
  useAppTheme();
  useContrast();
  useColorVision();
  useReducedMotionPreference();

  useEffect(() => {
    document.documentElement.classList.add('app-ready');
  }, []);

  return (
    <Router hook={useLoadedLocation} aroundNav={navigateWithLoadedPage}>
      <AppShell />
    </Router>
  );
}
