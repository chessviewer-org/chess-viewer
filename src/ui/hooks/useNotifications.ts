import { useCallback, useEffect, useRef, useState } from 'react';

export interface Notification {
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
  const timeoutRefs = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const timeouts = timeoutRefs.current;
    return () => {
      timeouts.forEach((timeout) => clearTimeout(timeout));
      timeouts.clear();
    };
  }, []);

  const removeNotification = useCallback((id: number): void => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    const timeout = timeoutRefs.current.get(id);
    if (timeout !== undefined) {
      clearTimeout(timeout);
      timeoutRefs.current.delete(id);
    }
  }, []);

  const addNotification = useCallback(
    (message: string, type: Notification['type']): void => {
      const timeouts = timeoutRefs.current;
      timeouts.forEach((timeout) => clearTimeout(timeout));
      timeouts.clear();

      const id = Date.now() + Math.random();
      const duration = NOTIFICATION_DURATIONS[type];
      setNotifications([{ id, message, type, duration }]);
      timeouts.set(
        id,
        setTimeout(() => removeNotification(id), duration)
      );
    },
    [removeNotification]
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
