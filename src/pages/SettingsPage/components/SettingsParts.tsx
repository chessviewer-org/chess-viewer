import { type ReactNode } from 'react';

import type { LucideIcon } from '@/assets/icons';
import styles from '@/pages/SettingsPage/styles/settings-parts.module.scss';

export function SettingsHeading({
  icon: Icon,
  title,
  description
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
}) {
  return (
    <div className={styles['headingWrapper']}>
      <h2 className={styles['headingTitle']}>
        <Icon className={styles['headingIcon']} aria-hidden="true" />
        {title}
      </h2>
      {description && <p className={styles['headingDesc']}>{description}</p>}
    </div>
  );
}

export function SettingsPanel({ children }: { children: ReactNode }) {
  return <div className={styles['panel']}>{children}</div>;
}

export function SettingsRow({
  title,
  description,
  control,
  children
}: {
  title: string;
  description: ReactNode;
  control: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={styles['row']}>
      <div className={styles['rowMain']}>
        <div className={styles['rowText']}>
          <h3 className={styles['rowTitle']}>{title}</h3>
          <p className={styles['rowDesc']}>{description}</p>
        </div>
        <div className={styles['rowControl']}>{control}</div>
      </div>
      {children}
    </section>
  );
}

export function SettingsCard({
  icon: Icon,
  title,
  description,
  action,
  children
}: {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={styles['card']}>
      <div className={styles['cardHeader']}>
        <Icon className={styles['cardIcon']} aria-hidden="true" />
        <div className={styles['cardHeading']}>
          <h3 className={styles['cardTitle']}>{title}</h3>
          <p className={styles['cardDesc']}>{description}</p>
        </div>
        {action}
      </div>
      {children && <div className={styles['cardBody']}>{children}</div>}
    </section>
  );
}

export function SettingsBlock({
  title,
  description,
  action,
  children
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles['blockSection']}>
      <div className={styles['blockHeader']}>
        <div className={styles['blockTitleWrapper']}>
          <h3 className={styles['blockTitle']}>{title}</h3>
          {action && <div className={styles['blockAction']}>{action}</div>}
        </div>
        {description && <p className={styles['blockDesc']}>{description}</p>}
      </div>
      <div className={styles['blockContent']}>{children}</div>
    </section>
  );
}
