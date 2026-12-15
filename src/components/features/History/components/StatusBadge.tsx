import { calculateStatus } from '@chessviewer-org/chess-viewer';
import { memo } from 'react';

import { CircleCheck, Clock, Hourglass } from '@/assets/icons';
import styles from '@/components/features/History/styles/status-badge.module.scss';

interface StatusBadgeProps {
  lastActiveAt: number;
  className?: string;
}

export const StatusBadge = memo(function StatusBadge({
  lastActiveAt,
  className = ''
}: StatusBadgeProps) {
  const status = calculateStatus(lastActiveAt);
  const statusConfig = {
    green: {
      label: 'Fresh',
      icon: CircleCheck
    },
    yellow: {
      label: 'Aging',
      icon: Clock
    },
    red: {
      label: 'Stale',
      icon: Hourglass
    }
  };
  const config = statusConfig[status];
  const IconComponent = config.icon;
  return (
    <span
      className={`${styles['badge']} ${className}`}
      data-status={status}
      title={config.label}
    >
      <IconComponent className={styles['icon']} />
      <span>{config.label}</span>
    </span>
  );
});
StatusBadge.displayName = 'StatusBadge';
