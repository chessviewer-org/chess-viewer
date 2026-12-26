import type React from 'react';
import { memo } from 'react';

import { AlertCircle, Info, X, XCircle } from '@/assets/icons';
import { type Label, t } from '@/lib/language/translate';

import styles from './styles/notification.module.scss';

type NotificationType = 'error' | 'warning' | 'info';

interface Notification {
  id: number;
  type: NotificationType;
  message: string;
  duration?: number;
}

const NOTIFICATION_STYLES: Record<
  NotificationType,
  {
    icon: React.ReactNode;
    label: Label;
    title: Label;
  }
> = {
  error: {
    icon: <XCircle className={styles.icon} aria-hidden="true" />,
    label: 'Error notification',
    title: 'Error'
  },
  warning: {
    icon: <AlertCircle className={styles.icon} aria-hidden="true" />,
    label: 'Warning notification',
    title: 'Warning'
  },
  info: {
    icon: <Info className={styles.icon} aria-hidden="true" />,
    label: 'Information notification',
    title: 'Information'
  }
};

interface NotificationContainerProps {
  notifications: Notification[];
  onRemove: (id: number) => void;
}

function NotificationContainer({
  notifications,
  onRemove
}: NotificationContainerProps) {
  const latestNotification = notifications.at(-1);

  return (
    <div
      className={styles.region}
      role="region"
      aria-label={t('Notifications')}
      aria-live="polite"
    >
      {latestNotification && (
        <Toast
          key={latestNotification.id}
          notification={latestNotification}
          onRemove={() => onRemove(latestNotification.id)}
        />
      )}
    </div>
  );
}

const Toast = memo(function Toast({
  notification,
  onRemove
}: {
  notification: Notification;
  onRemove: () => void;
}) {
  const { type, message } = notification;
  const durationMs = Math.max(Number(notification.duration) || 0, 0);
  const style = NOTIFICATION_STYLES[type] ?? NOTIFICATION_STYLES.info;

  return (
    <div
      role="alert"
      aria-label={t(style.label)}
      className={styles.toast}
      data-tone={type}
    >
      <div className={styles.iconBadge}>{style.icon}</div>

      <div className={styles.content}>
        <p className={styles.title}>{t(style.title)}</p>
        <p className={styles.message}>{message}</p>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className={styles.dismiss}
        aria-label={t('Dismiss notification')}
      >
        <X className={styles.dismissIcon} aria-hidden="true" />
      </button>

      <div className={styles.frame} aria-hidden="true">
        <div className={styles.edge} />
        <div className={styles.edgeAccent} />
        {durationMs > 0 && (
          <div
            className={styles.progress}
            style={
              { '--toast-duration': `${durationMs}ms` } as React.CSSProperties
            }
          />
        )}
      </div>
    </div>
  );
});

Toast.displayName = 'Toast';
export { NotificationContainer };
