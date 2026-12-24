import { useEffect, useState } from 'react';

import { History } from '@/assets/icons';
import {
  type SecurityEvent,
  securityEventsService
} from '@/modules/auth/security/securityEvents';
import styles from '@/views/settings/styles/security-activity.module.scss';

import { SettingsCard } from './SettingsParts';

const EVENT_LABELS: Record<string, string> = {
  SECURITY_REFRESH: 'Security re-verified',
  RECOVERY_CODES_GENERATED: 'Recovery codes generated',
  RECOVERY_CODE_SUCCESS: 'Recovery code used',
  RECOVERY_CODE_FAILURE: 'Recovery code failed',
  MFA_ENABLED: 'Two-factor enabled',
  MFA_DISABLED: 'Two-factor disabled',
  LOGIN_SUCCESS: 'Successful sign-in',
  LOGIN_FAILURE: 'Failed sign-in attempt',
  PASSWORD_CHANGE: 'Password changed'
};

function formatEventTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function SecurityActivity({ refreshSignal }: { refreshSignal: object }) {
  const [events, setEvents] = useState<SecurityEvent[] | 'loading' | 'failed'>(
    'loading'
  );

  useEffect(() => {
    let cancelled = false;
    void securityEventsService.recent(5).then((recent) => {
      if (!cancelled) setEvents(recent ?? 'failed');
    });
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  return (
    <SettingsCard
      icon={History}
      title="Recent activity"
      description="The latest security events on your account."
    >
      {events === 'loading' ? (
        <p className={styles.empty} aria-busy="true">
          Loading activity…
        </p>
      ) : events === 'failed' ? (
        <p className={styles.empty} role="alert">
          Your recent activity could not be loaded.
        </p>
      ) : events.length === 0 ? (
        <p className={styles.empty}>No recent activity to show.</p>
      ) : (
        <ul className={styles.list}>
          {events.map((event) => (
            <li key={event.id} className={styles.item}>
              <span
                className={styles.dot}
                data-failed={event.eventType.endsWith('FAILURE') || undefined}
                aria-hidden="true"
              />
              <span className={styles.eventLabel}>
                {EVENT_LABELS[event.eventType] ?? event.eventType}
              </span>
              <span className={styles.eventTime}>
                {formatEventTime(event.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
