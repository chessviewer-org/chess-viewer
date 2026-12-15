import { useCallback, useEffect, useState } from 'react';

import { Check, Code2, Copy, Heart, Megaphone } from '@/assets/icons';
import {
  ExternalLinkButton,
  InfoCard,
  Lead,
  SectionHeading
} from '@/components/layout/Sidebar/SectionParts';
import styles from '@/pages/AboutPage/styles/about.module.scss';
import { CRYPTO_WALLETS } from '@/pages/AboutPage/utils/aboutConstants';
import { REPO_URL } from '@/shared/constants/projectLinks';
import { useNotifications } from '@/shared/hooks/useNotifications';
import { NotificationContainer } from '@/shared/ui/NotificationContainer';

export function DonateSection() {
  const { notifications, error, removeNotification } = useNotifications();
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  useEffect(() => {
    if (copiedAddress === null) return undefined;
    const timer = setTimeout(() => setCopiedAddress(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedAddress]);

  const copyWallet = useCallback(
    (address: string) => {
      void navigator.clipboard
        .writeText(address)
        .then(() => setCopiedAddress(address))
        .catch(() => error('Could not copy address'));
    },
    [error]
  );

  return (
    <div className={styles.section}>
      <div className={styles.intro}>
        <SectionHeading icon={Heart} title="Donate" />
        <Lead>
          First, the important part: ChessViewer is completely free and will
          always stay that way. No ads on the site, no &quot;Premium&quot;
          subscription, no hidden feature locked behind a paywall. If this tool
          has saved you time and you would like to support the project, we would
          genuinely appreciate it. But it is never required or expected.
        </Lead>
      </div>

      <InfoCard title="Why do we take donations?">
        <p>
          To be upfront, right now we are only paying the domain cost out of
          pocket, and running everything else on free tiers. But as the project
          grows and more people use it, our database&apos;s free tier is bound
          to fill up eventually and we will have to move to a paid plan. Any
          small donation you make helps cover both our current domain cost and
          those database and server costs that are coming down the road.
        </p>
      </InfoCard>

      <InfoCard title="Donate with crypto">
        <p>Choose the matching network and check the address before sending.</p>
        <div className={styles.wallets}>
          {CRYPTO_WALLETS.map(({ label, address }) => (
            <div key={address} className={styles.wallet}>
              <h4 className={styles.walletLabel}>{label}</h4>
              <div className={styles.walletBox}>
                <code className={styles.walletAddress}>{address}</code>
                <button
                  type="button"
                  onClick={() => copyWallet(address)}
                  className={`${styles.copyButton} focus-ring`}
                  aria-label={
                    copiedAddress === address
                      ? `${label} wallet address copied`
                      : `Copy ${label} wallet address to clipboard`
                  }
                  title={`Copy ${label} wallet address`}
                >
                  {copiedAddress === address ? (
                    <Check className={styles.copyIcon} aria-hidden="true" />
                  ) : (
                    <Copy className={styles.copyIcon} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </InfoCard>

      <InfoCard title="Other ways to support, for free">
        <p>
          Money is not the only way to help. Contributing code, writing good bug
          reports, improving the documentation, and simply telling other chess
          players about the tool all make a real difference.
        </p>
        <ul className={styles.noteListTight}>
          <li className={styles.note}>
            <Code2 className={styles.noteIcon} aria-hidden="true" />
            <span>Contribute on GitHub.</span>
          </li>
          <li className={styles.note}>
            <Megaphone className={styles.noteIcon} aria-hidden="true" />
            <span>Share ChessViewer with people who make chess diagrams.</span>
          </li>
        </ul>
        <ExternalLinkButton href={REPO_URL} icon={Code2} className={styles.cta}>
          View the project on GitHub
        </ExternalLinkButton>
      </InfoCard>

      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}
