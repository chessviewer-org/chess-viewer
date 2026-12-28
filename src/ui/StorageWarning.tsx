import { useEffect, useState } from 'react';

import { AlertTriangle, X } from '@/assets/icons';
import { type Label, t } from '@/lib/language/translate';
import {
  isStorageNearlyFull,
  STORAGE_FULL_EVENT
} from '@/lib/platform/storageHealth';
import { Link } from '@/ui/Link';

import styles from './styles/storage-warning.module.scss';

type StorageState = 'full' | 'nearly-full' | null;

const MESSAGES: Record<Exclude<StorageState, null>, [Label, Label]> = {
  full: [
    'Browser storage is full.',
    'Recent changes could not be saved on this device. Free up space to keep working safely.'
  ],
  'nearly-full': [
    'Browser storage is almost full.',
    'Free up space soon so your work keeps saving on this device.'
  ]
};

export function StorageWarning() {
  const [state, setState] = useState<StorageState>(null);

  useEffect(() => {
    const showFull = () => setState('full');
    window.addEventListener(STORAGE_FULL_EVENT, showFull);
    void isStorageNearlyFull().then((nearlyFull) => {
      if (nearlyFull) setState((current) => current ?? 'nearly-full');
    });
    return () => window.removeEventListener(STORAGE_FULL_EVENT, showFull);
  }, []);

  if (!state) return null;
  const [title, detail] = MESSAGES[state];

  return (
    <div role="alert" className={styles.banner} data-state={state}>
      <AlertTriangle className={styles.icon} aria-hidden="true" />
      <p className={styles.text}>
        <strong>{t(title)}</strong> {t(detail)}
      </p>
      <Link href="/settings?tab=data" className={styles.action}>
        {t('Manage data')}
      </Link>
      <button
        type="button"
        className={styles.dismiss}
        aria-label={t('Dismiss storage warning')}
        onClick={() => setState(null)}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
