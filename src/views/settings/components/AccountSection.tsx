import { memo, useState } from 'react';

import { LogIn, User as UserIcon, UserPlus } from '@/assets/icons';
import { t, tDate } from '@/lib/language/translate';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { useModal } from '@/ui/Modal/hooks/useModal';
import styles from '@/views/settings/styles/account-section.module.scss';

import { AccountActions, AccountDetails } from './account/AccountInfo';
import { DeleteAccountModal } from './account/DeleteAccountModal';
import { EmailCard } from './account/EmailCard';
import { IdentityHeader } from './account/IdentityHeader';
import { SettingsHeading } from './SettingsParts';

function formatDateTime(iso: string | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return tDate(ms, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatProvider(provider: unknown): string | null {
  if (typeof provider !== 'string' || provider === '') return null;
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

export const AccountSection = memo(function AccountSection() {
  const { user, isAuthenticated, signOut } = useAuth();
  const { profile, setDisplayName, isLoading: loading } = useAuth();
  const displayName = profile.displayName;
  const { openAuthModal, showAlert } = useModal();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const createdAt = formatDateTime(user?.created_at);
  const lastSignInAt = formatDateTime(user?.last_sign_in_at);
  const provider = formatProvider(user?.app_metadata?.provider);

  return (
    <div className={styles.root}>
      <SettingsHeading icon={UserIcon} title={t('Account')} />
      <IdentityHeader
        displayName={displayName}
        email={user?.email ?? null}
        loading={loading}
        onSaveName={setDisplayName}
        isAuthenticated={isAuthenticated}
      />
      {isAuthenticated && (
        <EmailCard currentEmail={user?.email ?? ''} showAlert={showAlert} />
      )}
      <AccountDetails
        provider={provider}
        createdAt={createdAt}
        lastSignInAt={lastSignInAt}
        userId={user?.id ?? null}
        isAuthenticated={isAuthenticated}
      />
      {isAuthenticated ? (
        <>
          <AccountActions onDeleteClick={() => setShowDeleteModal(true)} />
          {showDeleteModal && (
            <DeleteAccountModal
              onClose={() => setShowDeleteModal(false)}
              onDeleted={() => {
                setShowDeleteModal(false);
                void signOut();
              }}
            />
          )}
        </>
      ) : (
        <section className={styles.cloudPanel}>
          <h3 className={styles.cloudTitle}>
            <UserPlus className={styles.icon} aria-hidden="true" />
            {t('Cloud Synchronization')}
          </h3>
          <p className={styles.cloudCopy}>
            {t(
              'Create a ChessViewer account to sync your boards, history, and custom themes across all your devices. Your current local data will be automatically migrated to the cloud.'
            )}
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className={styles.signUpButton}
            >
              <UserPlus className={styles.icon} aria-hidden="true" />
              {t('Add Account & Sync Now')}
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className={`${styles.signInButton} focus-ring`}
            >
              <LogIn className={styles.icon} aria-hidden="true" />
              {t('Sign In')}
            </button>
          </div>
        </section>
      )}
    </div>
  );
});

AccountSection.displayName = 'AccountSection';
