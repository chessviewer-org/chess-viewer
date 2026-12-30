import { AlertTriangle, Check, Copy, Download } from '@/assets/icons';
import { t } from '@/lib/language/translate';

import styles from './styles/backup-codes-card.module.scss';

interface BackupCodesCardProps {
  backupCodes: string[];
  copiedCode: string | null;
  onCopy: (code: string) => void;
  onDownload: () => void;
  onDone: () => void;
}

export function BackupCodesCard({
  backupCodes,
  copiedCode,
  onCopy,
  onDownload,
  onDone
}: BackupCodesCardProps) {
  if (backupCodes.length === 0)
    return (
      <div className={styles.card}>
        <div className={styles.header}>
          <h3 className={styles.title}>{t('Backup codes were not created')}</h3>
          <p role="alert" className={styles.description}>
            {t(
              'Two-factor authentication is on, but you have no backup codes. Turn it off and set it up again so you can still sign in if you lose your device.'
            )}
          </p>
        </div>
        <button onClick={onDone} className={styles.doneButton}>
          {t('Continue')}
        </button>
      </div>
    );

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.warningBadge}>
          <AlertTriangle className={styles.warningIcon} aria-hidden="true" />
        </div>
        <h3 className={styles.title}>{t('Save Your Backup Codes')}</h3>
        <p className={styles.description}>
          {t(
            'If you lose access to your device, you can use these backup codes to sign in. Each code can only be used once.'
          )}
        </p>
      </div>
      <div className={styles.codesBox}>
        <div className={styles.codes}>
          {backupCodes.map((code) => (
            <div key={code} className={styles.code}>
              <span>{code}</span>
              <button
                type="button"
                aria-label={
                  copiedCode === code
                    ? t('Copied {value}', { value: code })
                    : t('Copy {value}', { value: code })
                }
                onClick={() => onCopy(code)}
                className={styles.copyButton}
              >
                {copiedCode === code ? (
                  <Check className={styles.checkIcon} aria-hidden="true" />
                ) : (
                  <Copy className={styles.copyIcon} aria-hidden="true" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
      <button onClick={onDownload} className={styles.downloadButton}>
        <Download className={styles.buttonIcon} aria-hidden="true" />{' '}
        {t('Download Codes')}
      </button>
      <button onClick={onDone} className={styles.doneButton}>
        {t('I have saved them')}
      </button>
    </div>
  );
}
