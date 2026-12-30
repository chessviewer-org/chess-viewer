import { memo } from 'react';

import { CircleCheck, Clock, Hourglass } from '@/assets/icons';
import { calculateStatus } from '@/lib/history/entries';
import { t } from '@/lib/language/translate';
import styles from '@/modules/history/styles/status-badge.module.scss';
import { classNames } from '@/ui/classNames';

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
      label: t('Fresh'),
      icon: CircleCheck
    },
    yellow: {
      label: t('Aging'),
      icon: Clock
    },
    red: {
      label: t('Stale'),
      icon: Hourglass
    }
  };
  const config = statusConfig[status];
  const IconComponent = config.icon;
  return (
    <span
      className={classNames(styles.badge, className)}
      data-status={status}
      title={config.label}
    >
      <IconComponent className={styles.icon} />
      <span>{config.label}</span>
    </span>
  );
});
