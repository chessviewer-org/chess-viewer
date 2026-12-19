import { useState } from 'react';

import { LogOut } from '@/assets/icons';
import { logger } from '@/lib/platform/logger';
import { supabase } from '@/modules/auth/core/Supabase';
import { useModal } from '@/ui/Modal/ModalContext';
import { SettingsCard } from '@/views/settings/components/SettingsParts';
import styles from '@/views/settings/styles/active-sessions.module.scss';

export function ActiveSessions() {
  const { showAlert, showConfirm } = useModal();
  const [signingOutAll, setSigningOutAll] = useState(false);

  const handleSignOutAll = async () => {
    if (signingOutAll) return;
    const confirmed = await showConfirm(
      'Sign out everywhere',
      'This signs you out on every device and browser where you are logged in. You will need to sign in again. Continue?',
      'warning'
    );
    if (!confirmed) return;
    setSigningOutAll(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
    } catch (error: unknown) {
      logger.warn('Global sign-out failed:', error);
      void showAlert(
        'Could not sign out everywhere',
        'Something went wrong. Please try again in a moment.',
        'danger'
      );
      setSigningOutAll(false);
    }
  };

  return (
    <SettingsCard
      icon={LogOut}
      title="Active sessions"
      description="Sign out of every device and browser at once if you see a sign-in you don't recognise."
      action={
        <button
          type="button"
          onClick={handleSignOutAll}
          disabled={signingOutAll}
          className={styles.signOutButton}
        >
          {signingOutAll ? 'Signing out…' : 'Sign out everywhere'}
        </button>
      }
    />
  );
}
