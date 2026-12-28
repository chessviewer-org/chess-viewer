import { Suspense } from 'react';

import { t } from '@/lib/language/translate';
import { usePath } from '@/lib/routing/hooks/useRouting';

import { pageFor } from './pages';
import styles from './styles/router.module.scss';

export function AppRoutes() {
  const location = usePath();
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
          <span className={styles.label}>{t('Loading')}</span>
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}
