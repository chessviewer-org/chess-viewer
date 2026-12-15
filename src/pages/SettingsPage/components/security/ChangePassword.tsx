import { useState } from 'react';

import { KeyRound, RotateCcw } from '@/assets/icons';
import { supabase } from '@/auth/core/Supabase';
import { SettingsCard } from '@/pages/SettingsPage/components/SettingsParts';
import styles from '@/pages/SettingsPage/styles/change-password.module.scss';
import { useModal } from '@/shared/contexts/ModalContext';
import { logger } from '@/shared/utils/logger';

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

interface Props {
  email: string | undefined;
  onChanged: () => void;
}

export function ChangePassword({ email, onChanged }: Props) {
  const { showAlert } = useModal();
  const [sendingReset, setSendingReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const passwordValid =
    newPassword.length >= MIN_PASSWORD &&
    newPassword.length <= MAX_PASSWORD &&
    newPassword === confirmPassword;

  const handlePasswordReset = async () => {
    if (!email || sendingReset) return;
    setSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`
      });
      if (error) throw error;
      void showAlert(
        'Check your inbox',
        `We sent a password reset link to ${email}.`,
        'info'
      );
    } catch (error: unknown) {
      logger.warn('Password reset request failed:', error);
      void showAlert(
        'Could not send reset email',
        'Something went wrong. Please try again in a moment.',
        'danger'
      );
    } finally {
      setSendingReset(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!passwordValid || changingPassword) return;
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      void showAlert(
        'Password updated',
        'Your password has been changed. Use it the next time you sign in.',
        'info'
      );
      onChanged();
    } catch (error: unknown) {
      logger.warn('Password change failed:', error);
      void showAlert(
        'Could not change password',
        'We could not update your password. You may need to re-authenticate, then try again.',
        'danger'
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const mismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword;

  return (
    <SettingsCard
      icon={KeyRound}
      title="Password"
      description={`Use at least ${MIN_PASSWORD} characters. A new password applies immediately on this device.`}
    >
      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor="security-new-password" className={styles.fieldLabel}>
            New password
          </label>
          <input
            id="security-new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            maxLength={MAX_PASSWORD}
            disabled={changingPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="input-field"
          />
        </div>
        <div className={styles.field}>
          <label
            htmlFor="security-confirm-password"
            className={styles.fieldLabel}
          >
            Confirm new password
          </label>
          <input
            id="security-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            maxLength={MAX_PASSWORD}
            disabled={changingPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handlePasswordChange();
            }}
            aria-invalid={mismatch}
            aria-describedby={mismatch ? 'security-password-error' : undefined}
            className="input-field"
          />
        </div>
      </div>
      {mismatch && (
        <p id="security-password-error" className={styles.error}>
          Passwords do not match.
        </p>
      )}
      <div className={styles.actions}>
        <button
          type="button"
          onClick={() => void handlePasswordChange()}
          disabled={!passwordValid || changingPassword}
          className={`${styles.updateButton} focus-ring`}
        >
          {changingPassword ? 'Updating…' : 'Update password'}
        </button>
        <button
          type="button"
          onClick={handlePasswordReset}
          disabled={sendingReset}
          className={styles.resetButton}
        >
          <RotateCcw className={styles.buttonIcon} aria-hidden="true" />
          {sendingReset ? 'Sending…' : 'Email a reset link'}
        </button>
      </div>
    </SettingsCard>
  );
}
