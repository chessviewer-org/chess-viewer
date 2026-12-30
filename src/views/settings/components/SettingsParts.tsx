import { type ReactNode } from 'react';

import type { LucideIcon } from '@/assets/icons';
import styles from '@/views/settings/styles/settings-parts.module.scss';

interface SettingsHeadingProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
}

export function SettingsHeading({
  icon: Icon,
  title,
  description
}: SettingsHeadingProps) {
  return (
    <div className={styles.headingWrapper}>
      <h2 className={styles.headingTitle}>
        <Icon className={styles.headingIcon} aria-hidden="true" />
        {title}
      </h2>
      {description && <p className={styles.headingDesc}>{description}</p>}
    </div>
  );
}

interface SettingsPanelProps {
  children: ReactNode;
}

export function SettingsPanel({ children }: SettingsPanelProps) {
  return <div className={styles.panel}>{children}</div>;
}

interface SettingsRowProps {
  title: string;
  description: ReactNode;
  control: ReactNode;
  children?: ReactNode;
}

export function SettingsRow({
  title,
  description,
  control,
  children
}: SettingsRowProps) {
  return (
    <section className={styles.row}>
      <div className={styles.rowMain}>
        <div className={styles.rowText}>
          <h3 className={styles.rowTitle}>{title}</h3>
          <p className={styles.rowDesc}>{description}</p>
        </div>
        <div className={styles.rowControl}>{control}</div>
      </div>
      {children}
    </section>
  );
}

interface SettingsCardProps {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}

export function SettingsCard({
  icon: Icon,
  title,
  description,
  action,
  children
}: SettingsCardProps) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <Icon className={styles.cardIcon} aria-hidden="true" />
        <div className={styles.cardHeading}>
          <h3 className={styles.cardTitle}>{title}</h3>
          <p className={styles.cardDesc}>{description}</p>
        </div>
        {action}
      </div>
      {children && <div className={styles.cardBody}>{children}</div>}
    </section>
  );
}

interface SettingsBlockProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

export function SettingsBlock({
  title,
  description,
  action,
  children
}: SettingsBlockProps) {
  return (
    <section className={styles.blockSection}>
      <div className={styles.blockHeader}>
        <div className={styles.blockTitleWrapper}>
          <h3 className={styles.blockTitle}>{title}</h3>
          {action && <div className={styles.blockAction}>{action}</div>}
        </div>
        {description && <p className={styles.blockDesc}>{description}</p>}
      </div>
      <div className={styles.blockContent}>{children}</div>
    </section>
  );
}
