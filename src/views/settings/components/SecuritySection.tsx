import { memo, useState } from 'react';

import { ShieldCheck } from '@/assets/icons';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { TwoFactor } from '@/modules/auth/mfa/components/TwoFactor';
import { useMfa } from '@/modules/auth/mfa/hooks/useMfa';
import styles from '@/views/settings/styles/security-section.module.scss';

import { ActiveSessions } from './security/ActiveSessions';
import { ChangePassword } from './security/ChangePassword';
import { SecurityActivity } from './SecurityActivity';
import { SecurityOverview } from './SecurityOverview';
import { SettingsCard, SettingsHeading } from './SettingsParts';

function SignedInSecurity() {
  const { user } = useAuth();
  const mfa = useMfa();
  const [activityRefresh, setActivityRefresh] = useState(0);

  return (
    <>
      <SecurityOverview
        status={mfa.status}
        lastSignInAt={user?.last_sign_in_at}
      />
      <SettingsCard
        icon={ShieldCheck}
        title="Two-factor authentication"
        description="Use a one-time code from an authenticator app as a second step when you sign in."
      >
        <TwoFactor mfa={mfa} />
      </SettingsCard>
      <ChangePassword
        email={user?.email}
        onChanged={() => setActivityRefresh((n) => n + 1)}
      />
      <ActiveSessions />
      <SecurityActivity refreshSignal={activityRefresh} />
    </>
  );
}

export const SecuritySection = memo(function SecuritySection() {
  const { isAuthenticated } = useAuth();

  return (
    <div className={styles.root}>
      <SettingsHeading
        icon={ShieldCheck}
        title="Security"
        description="Control how you sign in and review recent activity on your account."
      />
      {isAuthenticated ? (
        <SignedInSecurity />
      ) : (
        <div className={styles.signedOut}>
          <p className={styles.signedOutTitle}>Sign in to manage security</p>
          <p className={styles.signedOutCopy}>
            Two-factor authentication and password management are available once
            you&apos;re signed in.
          </p>
        </div>
      )}
    </div>
  );
});

SecuritySection.displayName = 'SecuritySection';
