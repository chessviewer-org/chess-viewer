import { useEffect } from 'react';
import { Router } from 'wouter';

import {
  navigateWithLoadedPage,
  useLoadedLocation
} from '@/app/routes/loadedLocation';
import { useReducedMotionPreference } from '@/shared/hooks/useMotionPreferences';
import {
  useColorVision,
  useContrast
} from '@/shared/hooks/useVisualPreferences';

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
