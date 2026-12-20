import { useState } from 'react';

import { logger } from '@/lib/platform/logger';
import { forgetWorkspace } from '@/lib/platform/workspaceStore';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { supabase } from '@/modules/auth/core/Supabase';
import { forgetLibrary } from '@/modules/latex/project/projectLibrary';
import { Modal } from '@/ui/Modal/Modal';
import styles from '@/views/settings/styles/delete-account-modal.module.scss';

async function deleteOwnAccount(
  email: string,
  password: string,
  mfaCode: string | null
) {
  const { error: authError, data } = await supabase.auth.confirmPassword({
    email,
    password
  });
  if (authError)
    throw new Error(
      authError.name === 'AuthApiError' || authError.status === 400
        ? 'Invalid password. Please try again.'
        : authError.message
    );

  if (mfaCode !== null) {
    const factor = data.user?.factors?.find((f) => f.status === 'verified');
    if (!factor) throw new Error('MFA factor not found.');

    const { data: challenge, error: challengeError } =
      await supabase.auth.mfa.challenge({ factorId: factor.id });
    if (challengeError) throw challengeError;
    if (!challenge) throw new Error('Challenge failed');

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: factor.id,
      challengeId: challenge.id,
      code: mfaCode
    });
    if (verifyError) throw new Error('Invalid MFA code.');
  }

  const { error: rpcError } = await supabase.rpc('delete_own_account');
  if (rpcError) throw rpcError;
}

export function DeleteAccountModal({
  isOpen,
  onClose,
  onDeleted
}: {
  isOpen: boolean;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { user } = useAuth();
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMfaActive = (user?.factors ?? []).some(
    (f: { status: string }) => f.status === 'verified'
  );

  const handleDelete = async () => {
    if (!user?.email) return;
    setLoading(true);
    setError(null);
    try {
      await deleteOwnAccount(
        user.email,
        password,
        isMfaActive ? mfaCode : null
      );
      localStorage.clear();
      await Promise.all([forgetWorkspace(), forgetLibrary()]).catch(
        (cleanup: unknown) =>
          logger.error('Could not clear local workspace data:', cleanup)
      );
      onDeleted();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Deletion failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title="Delete Account"
      type="danger"
      onConfirm={handleDelete}
      onCancel={onClose}
    >
      <div className={styles.root}>
        <p className={styles.warning}>
          This is your last chance. Deleting your account will permanently
          remove all your saved boards, history, and preferences from the cloud.
        </p>
        <div className={styles.fields}>
          <div>
            <label htmlFor="del-password" className={styles.label}>
              Current Password
            </label>
            <input
              id="del-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={styles.input}
            />
          </div>
          {isMfaActive && (
            <div>
              <label htmlFor="del-mfa" className={styles.label}>
                2FA Verification Code
              </label>
              <input
                id="del-mfa"
                type="text"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="6-digit code"
                maxLength={6}
                className={styles.input}
              />
            </div>
          )}
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          {loading && (
            <p className={`${styles.progress} animate-pulse`}>
              Erase in progress...
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
