import { Shield } from '@/assets/icons';
import {
  InfoCard,
  Lead,
  SectionHeading
} from '@/components/layout/Sidebar/SectionParts';
import styles from '@/pages/AboutPage/styles/about.module.scss';
import { CONTACT_EMAIL } from '@/shared/constants/projectLinks';

export function PrivacySection() {
  return (
    <div className={styles.section}>
      <div className={styles.intro}>
        <SectionHeading icon={Shield} title="Privacy" />
        <Lead>
          ChessViewer is built on a simple, transparent idea: your personal
          information and what you do here is absolutely none of our business.
          Everything happens right in your browser. There are no ads, no
          tracking cookies and no advertising pixels on the site. Without an
          account, the positions you build stay on your device — the only
          exception is a database search you start yourself.
        </Lead>
      </div>

      <InfoCard title="What stays on your device (local)?">
        <p>
          The positions you build, your move trees, favorites, board colors and
          style settings are stored in your browser&apos;s local storage. Your
          FEN history and saved engine results are stored in your browser&apos;s
          IndexedDB. Editing, exporting and computer analysis all run on your
          own device; no image, position or result is sent to an outside server
          to be rendered or analysed.
        </p>
        <p>
          In short, as long as you do not create an account or press a database
          search button, nothing you do leaves your browser.
        </p>
      </InfoCard>

      <InfoCard title="No tracking cookies, no ads">
        <p>
          There are no advertising cookies and no tracking pixels running in the
          background. The only kind of storage ChessViewer uses in your browser
          is functional — it just remembers your history so you do not start
          from zero every time you come back.
        </p>
        <p>
          To know whether people actually use the site, we count visits with
          Cloudflare Web Analytics. It sets no cookies, does not use your
          browser storage and does not fingerprint you. It only shows us totals,
          such as how many visits a page had and which countries they came from.
          It never sees the positions you build or what you export: shared links
          keep the position after the # in the address, which your browser never
          sends to any server.
        </p>
      </InfoCard>

      <InfoCard title="Optional accounts and cloud sync">
        <p>
          To say it again: you do not need an account to use the project.
          Creating one only makes sense if you want your settings and history to
          sync across devices — say, from your phone to your computer. That is
          the one and only reason accounts exist.
        </p>
        <p>
          When you sign in, your data syncs to the cloud through Supabase. Every
          table is protected by row-level security, so other users cannot read
          or change your data. Like any hosted service, the database itself is
          run by Supabase and administered by the project.
        </p>
        <p>
          Remember, the copy in your browser is always the primary one. The
          cloud is just a convenience layered on top. If your connection drops
          while the page is open, your local data stays intact and syncs again
          later.
        </p>
      </InfoCard>

      <InfoCard title="How is your account protected?">
        <p>
          Sign-in and data storage run directly through Supabase. You can turn
          on Two-Factor Authentication (2FA) on your account for extra
          protection — we strongly recommend it.
        </p>
      </InfoCard>

      <InfoCard title="External database searches">
        <p>
          If you press <strong>Search</strong> under the board, the FEN of that
          standard position is sent to ChessViewer&apos;s search service, which
          asks Lichess and ChessDB on your behalf. Your history and account
          details are never included, and fairy positions are never sent. The
          site never searches on its own in the background.
        </p>
        <p>
          To keep bots out, a search may first ask for a Cloudflare Turnstile
          check. The service stores your IP address only as a one-way hash,
          together with your browser&apos;s user agent, to remember that check
          for 24 hours and to limit the number of requests; unused entries are
          deleted after 180 days. Search results are cached for 7 days by board
          position, without any link to you. <strong>Open</strong> on PDB and
          YACPDB simply opens their site in a new tab.
        </p>
      </InfoCard>

      <InfoCard title="Your data, your call">
        <p>
          You can download a backup of your local data from the &quot;Data
          Management&quot; section in Settings, restore it whenever you want, or
          wipe it completely with one click. Saved engine results are a cache:
          they are cleared with your data but not included in the backup. To
          delete your account and all your cloud data for good, use{' '}
          <strong>Delete Account</strong> in Settings, or email us at{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className={styles.strongLink}>
            {CONTACT_EMAIL}
          </a>{' '}
          and we will remove it for you.
        </p>
      </InfoCard>
    </div>
  );
}
