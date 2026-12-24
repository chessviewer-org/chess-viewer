import { useCallback, useEffect, useState } from 'react';

interface Notification {
  id: number;
  message: string;
  type: 'error' | 'info' | 'warning';
  duration: number;
}

const NOTIFICATION_DURATIONS: Record<Notification['type'], number> = {
  info: 2500,
  warning: 4000,
  error: 4500
};

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    const [shown] = notifications;
    if (!shown) return;
    const timer = setTimeout(() => setNotifications([]), shown.duration);
    return () => clearTimeout(timer);
  }, [notifications]);

  const removeNotification = useCallback(
    (id: number): void =>
      setNotifications((prev) => prev.filter((n) => n.id !== id)),
    []
  );

  const addNotification = useCallback(
    (message: string, type: Notification['type']): void =>
      setNotifications([
        {
          id: Date.now() + Math.random(),
          message,
          type,
          duration: NOTIFICATION_DURATIONS[type]
        }
      ]),
    []
  );

  const error = useCallback(
    (message: string): void => addNotification(message, 'error'),
    [addNotification]
  );

  const info = useCallback(
    (message: string): void => addNotification(message, 'info'),
    [addNotification]
  );

  const warning = useCallback(
    (message: string): void => addNotification(message, 'warning'),
    [addNotification]
  );

  return { notifications, error, info, warning, removeNotification };
}
