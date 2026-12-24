import { Suspense } from 'react';
import { useLocation } from 'wouter';

import { pageFor } from './pages';
import styles from './styles/router.module.scss';

export function AppRoutes() {
  const [location] = useLocation();
  const { Component } = pageFor(location);

  return (
    <Suspense
      fallback={
        <div className={styles.fallback} role="status">
          <span className={styles.board} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className={styles.label}>Loading</span>
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}
