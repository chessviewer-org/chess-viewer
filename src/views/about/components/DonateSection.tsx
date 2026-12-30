import { useCallback, useEffect, useState } from 'react';

import { Check, Copy, Heart } from '@/assets/icons';
import { Code2, Megaphone } from '@/assets/icons/pageIcons';
import { REPO_URL } from '@/config/projectLinks';
import { fillText } from '@/lib/utils/richText';
import { useNotifications } from '@/ui/hooks/useNotifications';
import { ExternalLinkButton } from '@/ui/layout/Sidebar/SectionParts';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';
import { CRYPTO_WALLETS } from '@/views/about/utils/aboutConstants';

import { SectionIntro } from './SectionIntro';
import { TextCard } from './TextCard';

export function DonateSection() {
  const { page, donate } = aboutText.read();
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
        .catch(() => error(donate.crypto.failed));
    },
    [donate, error]
  );

  return (
    <div className={styles.section}>
      <SectionIntro icon={Heart} title={page.tabs.donate} lead={donate.lead} />

      <TextCard title={donate.why.title} body={donate.why.body} />

      <TextCard title={donate.crypto.title} body={donate.crypto.body}>
        <div className={styles.wallets}>
          {CRYPTO_WALLETS.map(({ label, address }) => (
            <div key={address} className={styles.wallet}>
              <h4 className={styles.walletLabel}>{label}</h4>
              <div className={styles.walletBox}>
                <code className={styles.walletAddress} dir="ltr">
                  {address}
                </code>
                <button
                  type="button"
                  onClick={() => copyWallet(address)}
                  className={`${styles.copyButton} focus-ring`}
                  aria-label={
                    copiedAddress === address
                      ? fillText(donate.crypto.copied, { wallet: label })
                      : fillText(donate.crypto.copyLabel, { wallet: label })
                  }
                  title={fillText(donate.crypto.copy, { wallet: label })}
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
      </TextCard>

      <TextCard title={donate.other.title} body={donate.other.body}>
        <ul className={styles.noteListTight}>
          <li className={styles.note}>
            <Code2 className={styles.noteIcon} aria-hidden="true" />
            <span>{donate.other.code}</span>
          </li>
          <li className={styles.note}>
            <Megaphone className={styles.noteIcon} aria-hidden="true" />
            <span>{donate.other.share}</span>
          </li>
        </ul>
        <ExternalLinkButton href={REPO_URL} icon={Code2} className={styles.cta}>
          {donate.other.action}
        </ExternalLinkButton>
      </TextCard>

      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}
