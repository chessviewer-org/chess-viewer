import { Clock } from '@/assets/icons';
import { ShieldCheck, ShieldX } from '@/assets/icons/pageIcons';
import { type Label, t, tDate } from '@/lib/language/translate';
import type { MfaStatus } from '@/modules/auth/mfa/types';
import styles from '@/views/settings/styles/security-overview.module.scss';

function formatDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return tDate(ms, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

const STATUS_LABELS: Record<MfaStatus, Label> = {
  loading: 'Checking…',
  enabled: 'Enabled',
  disabled: 'Not enabled',
  unknown: 'Could not check'
};

interface SecurityOverviewProps {
  status: MfaStatus;
  lastSignInAt: string | null | undefined;
}

export function SecurityOverview({
  status,
  lastSignInAt
}: SecurityOverviewProps) {
  const lastSignIn = formatDateTime(lastSignInAt);

  return (
    <div className={styles.grid}>
      <div className={styles.tile}>
        {status === 'enabled' ? (
          <ShieldCheck
            className={`${styles.icon} ${styles.iconActive}`}
            aria-hidden="true"
          />
        ) : (
          <ShieldX className={styles.icon} aria-hidden="true" />
        )}
        <div className={styles.text}>
          <p className={styles.label}>{t('Two-factor')}</p>
          <p className={styles.value}>{t(STATUS_LABELS[status])}</p>
        </div>
      </div>

      <div className={styles.tile}>
        <Clock className={styles.icon} aria-hidden="true" />
        <div className={styles.text}>
          <p className={styles.label}>{t('Last sign-in')}</p>
          <p className={`${styles.value} ${styles.valueTruncated}`}>
            {lastSignIn ?? t('Unknown')}
          </p>
        </div>
      </div>
    </div>
  );
}
