import { renderSVG } from 'uqr';

import { t } from '@/lib/language/translate';

import styles from './styles/scan-qr-card.module.scss';

export function ScanQrCard({
  totpUri,
  secret,
  verifyCode,
  isSubmitting,
  onCodeChange,
  onVerify
}: {
  totpUri: string;
  secret: string | null;
  verifyCode: string;
  isSubmitting: boolean;
  onCodeChange: (code: string) => void;
  onVerify: (e: React.FormEvent) => void;
}) {
  return (
    <div className={styles.card}>
      <h3 className={styles.title}>{t('Scan QR Code')}</h3>
      <p className={styles.description}>
        {t(
          'Scan this code with your authenticator app (Google Authenticator, Authy, etc).'
        )}
      </p>
      <div className={styles.qr}>
        <div
          dangerouslySetInnerHTML={{ __html: renderSVG(totpUri) }}
          style={{ width: 200, height: 200 }}
        />
      </div>
      {secret && (
        <div className={styles.secret}>
          <p className={styles.secretHint}>
            {t('Or enter this setup key manually:')}
          </p>
          <code className={styles.secretKey}>{secret}</code>
        </div>
      )}
      <form onSubmit={onVerify} className={styles.form}>
        <div>
          <label htmlFor="mfa-verify-code" className={styles.label}>
            {t('Verification Code')}
          </label>
          <input
            id="mfa-verify-code"
            type="text"
            maxLength={6}
            placeholder="000000"
            className={styles.codeInput}
            value={verifyCode}
            onChange={(e) => onCodeChange(e.target.value.replaceAll(/\D/g, ''))}
            required
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting || verifyCode.length !== 6}
          className={styles.submitButton}
        >
          {isSubmitting ? t('Verifying...') : t('Verify and Enable')}
        </button>
      </form>
    </div>
  );
}
