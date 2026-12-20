import type React from 'react';
import { memo } from 'react';

import { AlertCircle, Info, X, XCircle } from '@/assets/icons';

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
    label: string;
    title: string;
  }
> = {
  error: {
    icon: (
      <XCircle className={styles['icon']} strokeWidth={2} aria-hidden="true" />
    ),
    label: 'Error notification',
    title: 'Error'
  },
  warning: {
    icon: (
      <AlertCircle
        className={styles['icon']}
        strokeWidth={2}
        aria-hidden="true"
      />
    ),
    label: 'Warning notification',
    title: 'Warning'
  },
  info: {
    icon: (
      <Info className={styles['icon']} strokeWidth={2} aria-hidden="true" />
    ),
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
  const latestNotification =
    Array.isArray(notifications) && notifications.length > 0
      ? notifications.at(-1)
      : null;

  return (
    <div
      className={styles['region']}
      role="region"
      aria-label="Notifications"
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
      aria-label={style.label}
      className={styles['toast']}
      data-tone={type}
    >
      <div className={styles['iconBadge']}>{style.icon}</div>

      <div className={styles['content']}>
        <p className={styles['title']}>{style.title}</p>
        <p className={styles['message']}>{message}</p>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className={styles['dismiss']}
        aria-label="Dismiss notification"
      >
        <X className={styles['dismissIcon']} aria-hidden="true" />
      </button>

      <div className={styles['frame']} aria-hidden="true">
        <div className={styles['edge']} />
        <div className={styles['edgeAccent']} />
        {durationMs > 0 && (
          <div
            className={styles['progress']}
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
