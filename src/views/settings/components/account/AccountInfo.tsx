import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  type LucideIcon,
  Mail,
  Trash2
} from '@/assets/icons';
import {
  Fingerprint,
  KeyRound,
  ShieldAlert,
  ShieldCheck
} from '@/assets/icons/pageIcons';
import { CONTACT_EMAIL } from '@/config/projectLinks';
import { useCopyToClipboard } from '@/lib/hooks/useDom';
import { tRich } from '@/lib/language/richPhrase';
import { t } from '@/lib/language/translate';
import styles from '@/views/settings/styles/account-info.module.scss';

interface AccountActionsProps {
  onDeleteClick: () => void;
}

export function AccountActions({ onDeleteClick }: AccountActionsProps) {
  return (
    <section className={styles.dangerZone}>
      <h3 className={styles.dangerTitle}>
        <ShieldAlert className={styles.icon} aria-hidden="true" />
        {t('Manage Account')}
      </h3>
      <p className={styles.dangerCopy}>
        {tRich(
          'Permanently erase your account and all associated cloud data. This action is irreversible. If you prefer support-handled deletion, email us with your {id}.',
          {
            id: (
              <span className={styles.strong}>
                {t('Support Verification ID')}
              </span>
            )
          }
        )}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          onClick={onDeleteClick}
          className={styles.deleteButton}
        >
          <Trash2 className={styles.icon} aria-hidden="true" />
          {t('Delete Account')}
        </button>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=Account%20deletion%20request`}
          className={`${styles.supportLink} focus-ring`}
        >
          <Mail className={styles.icon} aria-hidden="true" />
          {t('Contact support to delete')}
        </a>
      </div>
    </section>
  );
}

interface AccountDetailsProps {
  provider: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
  userId: string | null;
  isAuthenticated: boolean;
}

export function AccountDetails({
  provider,
  createdAt,
  lastSignInAt,
  userId,
  isAuthenticated
}: AccountDetailsProps) {
  return (
    <section className={styles.details}>
      <h3 className={styles.detailsTitle}>{t('Account Details')}</h3>
      {provider && (
        <InfoRow icon={KeyRound} label={t('Sign-in method')} value={provider} />
      )}
      {createdAt && (
        <InfoRow
          icon={CalendarDays}
          label={t('Member since')}
          value={createdAt}
        />
      )}
      {lastSignInAt && (
        <InfoRow icon={Clock} label={t('Last sign-in')} value={lastSignInAt} />
      )}
      {userId && isAuthenticated ? (
        <>
          <CopyRow icon={Fingerprint} label={t('User ID')} value={userId} />
          <CopyRow
            icon={ShieldCheck}
            label={t('Support Verification ID')}
            value={userId.slice(0, 8).toUpperCase()}
          />
        </>
      ) : (
        <InfoRow
          icon={Fingerprint}
          label={t('Account')}
          value={t('Local only')}
        />
      )}
    </section>
  );
}

interface CopyRowProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

function CopyRow({ icon: Icon, label, value }: CopyRowProps) {
  const [copied, copyValue] = useCopyToClipboard();
  const handleCopy = () => copyValue(value);
  return (
    <div className={styles.row}>
      <span className={`${styles.rowLabel} ${styles.rowLabelFixed}`}>
        <Icon className={styles.mutedIcon} aria-hidden="true" />
        {label}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className={styles.copyButton}
        title={t('Copy to clipboard')}
      >
        <span className={styles.copyValue}>{value}</span>
        {copied ? (
          <Check
            className={`${styles.copyStatusIcon} ${styles.copiedIcon}`}
            aria-hidden
          />
        ) : (
          <Copy className={styles.copyStatusIcon} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface InfoRowProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

function InfoRow({ icon: Icon, label, value }: InfoRowProps) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>
        <Icon className={styles.mutedIcon} aria-hidden="true" />
        {label}
      </span>
      <span className={styles.infoValue}>{value}</span>
    </div>
  );
}
