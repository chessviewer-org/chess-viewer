import type { ReactNode } from 'react';

import { Logo } from '@/shared/ui/Logo';

import styles from './styles/status-page.module.scss';

interface StatusPageProps {
  code: string;
  title: string;
  lead: string;
  fullscreen?: boolean;
  role?: 'alert';
  children: ReactNode;
}

export function StatusPage({
  code,
  title,
  lead,
  fullscreen = false,
  role,
  children
}: StatusPageProps) {
  return (
    <div
      role={role}
      className={
        fullscreen
          ? `${styles['page']} ${styles['fullscreen']}`
          : styles['page']
      }
    >
      <div className={styles['card']}>
        <Logo className={styles['logo']} />
        <p className={styles['code']}>{code}</p>
        <h1 className={styles['title']}>{title}</h1>
        <p className={styles['lead']}>{lead}</p>
        {children}
      </div>
    </div>
  );
}
