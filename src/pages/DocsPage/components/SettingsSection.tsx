import styles from '@/pages/DocsPage/styles/docs.module.scss';
import { CONTACT_EMAIL } from '@/shared/constants/projectLinks';

import {
  Bullets,
  type DocRow,
  type DocSection,
  DocTable,
  PageLink,
  Term
} from './DocsParts';

const SETTINGS: readonly DocRow[] = [
  {
    id: 'account',
    cells: ['Account', 'Display name, account details and cloud sync.']
  },
  {
    id: 'appearance',
    cells: [
      'Appearance & Accessibility',
      'Light, Dark or System theme; Default or High contrast; colour vision mode (deuteranopia, protanopia, tritanopia), reduced motion and drag sensitivity.'
    ]
  },
  {
    id: 'board-style',
    cells: [
      'Board Style',
      'Square colours and piece set for the board and exports.'
    ]
  },
  {
    id: 'security',
    cells: [
      'Security',
      'Two-factor authentication, password changes, signing out of every device and recent security activity. Signed-in accounts only.'
    ]
  },
  {
    id: 'data-management',
    cells: [
      'Data Management',
      'Storage used per category with its own Clear button, JSON backup export and import, clear FEN history or reset all data.'
    ]
  }
];

export const settingsSection: DocSection = {
  intro: (
    <>
      <PageLink href="/settings">Settings</PageLink> holds your preferences,
      your data and, if you sign in, your account and security.
    </>
  ),
  topics: [
    {
      id: 'settings-pages',
      title: 'Settings pages',
      body: (
        <>
          <DocTable head={['Page', 'What it controls']} rows={SETTINGS} />
        </>
      )
    },
    {
      id: 'device-preferences',
      title: 'Theme, contrast, motion and drag sensitivity',
      body: (
        <>
          <p>
            <Term>System</Term> follows your operating system’s theme.{' '}
            <Term>High contrast</Term> makes app controls easier to distinguish.
            Color vision modes preview the interface with deuteranopia,
            protanopia or tritanopia; exported diagrams are unaffected. Board
            Style is separate from the app’s light or dark appearance.
          </p>
          <p>
            Choose system motion, reduced motion, or full motion. Drag
            sensitivity ranges from Low (ignore stray touches) to High (pick up
            sooner); use click or tap placement if a gesture is difficult.
          </p>
        </>
      )
    },
    {
      id: 'accounts-and-sync',
      title: 'Accounts and sync',
      body: (
        <>
          <Bullets>
            <li>
              An account is optional. Create one under{' '}
              <PageLink href="/auth/sign-up">Sign Up</PageLink> to sync history
              and settings across devices; eligible local history and
              preferences can be uploaded when you first sign in. Sync does not
              move downloaded files or the whole browser workspace.
            </li>
            <li>
              Data is stored in Supabase with row-level security: only your
              account can read or write your rows.
            </li>
            <li>
              Turn on <Term>two-factor authentication</Term> under Security for
              extra protection. Sign-in then asks for a code from your
              authenticator app.
            </li>
            <li>
              To delete your account and all cloud data, use{' '}
              <Term>Delete Account</Term> under Account, or email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={styles.strongLink}>
                {CONTACT_EMAIL}
              </a>
              .
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'account-management',
      title: 'Account profile, email and password recovery',
      body: (
        <>
          <Bullets>
            <li>
              <PageLink href="/auth/sign-up">Sign Up</PageLink> to create an
              account, then verify the email address. If you cannot sign in,
              open{' '}
              <PageLink href="/auth/forgot-password">Forgot password</PageLink>{' '}
              and use the link sent to your email to set a new password.
            </li>
            <li>
              In Account, edit your display name with the pencil. To change the
              email address, use <Term>Update Email</Term> and follow the link
              at the new address. The current address remains in use until the
              change is confirmed.
            </li>
            <li>
              <Term>Account Details</Term> shows sign-in method, membership
              date, last sign-in, user ID and support verification ID. Use the
              support verification ID when requested by support.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'two-factor-recovery',
      title: 'Two-factor authentication, recovery codes and sessions',
      body: (
        <>
          <Bullets>
            <li>
              Enable two-factor authentication in <Term>Security</Term>. Add the
              account to an authenticator app, then enter its verification code
              to finish setup.
            </li>
            <li>
              Keep the recovery codes in a safe place. If the authenticator is
              unavailable, choose the recovery code option when verifying
              sign-in. A used code cannot be used again.
            </li>
            <li>
              Under <Term>Recent activity</Term> review the latest security
              events, such as password changes or unsuccessful sign-ins. If you
              see an unfamiliar event, use <Term>Sign out everywhere</Term> and
              change your password.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'backups',
      title: 'Backups',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Export Data</Term> downloads a JSON backup of your boards,
              history and preferences from this browser.
            </li>
            <li>
              <Term>Import Data</Term> restores a backup: saved settings in the
              file replace the current ones, and history is merged with what is
              already saved.
            </li>
            <li>
              Clearing this site’s browser data can remove work beyond what the
              account syncs. Export a backup and save your LaTeX projects
              separately first.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'backup-scope',
      title: 'What a backup and cloud sync include',
      body: (
        <>
          <DocTable
            head={['Item', 'How to keep or transfer it']}
            rows={[
              {
                id: 'history',
                cells: [
                  'History and favorites',
                  'Account sync, History JSON, or Settings → Export Data.'
                ]
              },
              {
                id: 'settings',
                cells: [
                  'Supported preferences',
                  'Account sync or Settings JSON backup.'
                ]
              },
              {
                id: 'latex',
                cells: [
                  'LaTeX projects',
                  'Save project JSON for each project. The project library does not sync with your account.'
                ]
              },
              {
                id: 'analysis',
                cells: [
                  'Engine evaluations',
                  'Local cache. Save important results with the analysis download action.'
                ]
              },
              {
                id: 'images',
                cells: [
                  'PNG, JPEG, SVG and ZIP files',
                  'Keep the downloaded files in your own folders or backup.'
                ]
              }
            ]}
          />
          <p>
            Settings imports accept JSON backups up to 64 MB. Refresh after
            restoring settings or clearing a category so the open app reloads
            its preferences. Clearing <Term>Board &amp; display</Term> also
            clears cached engine results. Save backups before clearing data.
          </p>
        </>
      )
    }
  ]
};
