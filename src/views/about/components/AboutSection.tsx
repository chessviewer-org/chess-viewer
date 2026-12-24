import { Link } from 'wouter';

import { Globe, Info, Scale, Server } from '@/assets/icons';
import { REPO_URL } from '@/config/projectLinks';
import {
  FactList,
  FactRow,
  InfoCard,
  Lead,
  SectionHeading
} from '@/ui/layout/Sidebar/SectionParts';
import styles from '@/views/about/styles/about.module.scss';
import { LICENSE_NAME } from '@/views/about/utils/aboutConstants';

export function AboutSection() {
  return (
    <div className={styles.sectionWide}>
      <div className={styles.intro}>
        <SectionHeading icon={Info} title="About ChessViewer" />
        <Lead>
          Simply put, ChessViewer is a free tool that lets you build chess
          positions — orthodox or fairy — and turn them into high-quality images
          for print or screen, or into LaTeX for a book. Drag the pieces onto
          the board however you want, pick a style, and download. Nothing to
          install, no sign-up — it all runs right in your browser.
        </Lead>
      </div>

      <InfoCard title="Why does this exist?">
        <p>
          Say you need a clean chess board image for a book, an article, a
          YouTube video, or a worksheet for your students. That&apos;s exactly
          what ChessViewer is for. Its main job is to turn the position you
          build into the sharpest, cleanest diagram possible. When you want to
          check a position, Stockfish analyses standard chess and Popeye solves
          fairy chess problems — both run inside your browser. It will not play
          a game against you.
        </p>
        <p>
          And it is completely free — no annoying ads, no code tracking you in
          the background, no &quot;upgrade to Premium&quot; popups.
        </p>
      </InfoCard>

      <InfoCard title="Who is it for?">
        <ul className={styles.audienceList}>
          <li>
            <strong className={styles.term}>Teachers and coaches:</strong>{' '}
            putting together worksheets or slides for students.
          </li>
          <li>
            <strong className={styles.term}>Writers and bloggers:</strong>{' '}
            adding crisp, print-quality (high-DPI) images to articles or books.
          </li>
          <li>
            <strong className={styles.term}>YouTubers and streamers:</strong>{' '}
            making custom board images for video thumbnails.
          </li>
          <li>
            <strong className={styles.term}>Problem composers:</strong> setting
            up fairy chess problems with Popeye pieces and conditions, checking
            them with the solver and preparing them for print.
          </li>
          <li>
            <strong className={styles.term}>Developers:</strong> turning a FEN
            string straight into an image without any hassle.
          </li>
        </ul>
      </InfoCard>

      <InfoCard title="What can you do with it?">
        <ul className={styles.featureList}>
          <li>
            <strong className={styles.term}>Simple controls.</strong> Just grab
            a piece and drop it where you want on the board. Flip the board,
            hide or show coordinates — it all works the way you&apos;d expect.
          </li>
          <li>
            <strong className={styles.term}>FEN support.</strong> Got a FEN
            string handy? Paste it in and watch the board update instantly. If
            something is off, ChessViewer flags it before you export.
          </li>
          <li>
            <strong className={styles.term}>Real quality.</strong>{' '}
            <Link href="/export" className={styles.inlineLink}>
              Export a diagram
            </Link>{' '}
            as PNG, JPEG, or SVG. You can push the quality up to 1200 DPI —
            print-shop level.
          </li>
          <li>
            <strong className={styles.term}>Batch export.</strong> Need several
            positions for a worksheet or an article? Paste up to 10 FEN strings
            into{' '}
            <Link href="/advanced-fen" className={styles.inlineLink}>
              batch export
            </Link>{' '}
            and download every image in a single ZIP.
          </li>
          <li>
            <strong className={styles.term}>Fairy chess.</strong> Neutral and
            rotated pieces, 162 named Popeye walks, every Popeye condition and
            option, Popeye file import and export, and Popeye 4.103 to solve the
            problem.
          </li>
          <li>
            <strong className={styles.term}>LaTeX Studio.</strong> Turn up to
            100 positions into LaTeX for books and bulletins, with credits,
            stipulations and solutions.
          </li>
          <li>
            <strong className={styles.term}>Computer analysis.</strong>{' '}
            Stockfish 18 or 19 for standard positions, with candidate lines and
            a move tree; all computation stays on your device.
          </li>
          <li>
            <strong className={styles.term}>Your look, your call.</strong>{' '}
            Change the board colors and piece style to match whatever
            you&apos;re working on.
          </li>
          <li>
            <strong className={styles.term}>Auto-save.</strong> Nothing you are
            working on gets lost — positions are saved to your history on this
            device. Search, tag and favourite them, and pick up where you left
            off any time.
          </li>
          <li>
            <strong className={styles.term}>Database lookup.</strong> Wondering
            if a position has ever been played before? Check a standard position
            against Lichess and ChessDB in one click, or jump straight to a
            pre-filled search on PDB and YACPDB (both require you to be logged
            in on their own site).
          </li>
        </ul>
      </InfoCard>

      <InfoCard title="Do I have to sign up?">
        <p>
          Not at all. Open the site and start working — everything stays in your
          browser. If you do create an account, you get one extra perk: your
          positions and settings sync across your devices, phone and computer
          alike. Your data is protected by row-level security in the database —
          only your account can read your rows, nobody else&apos;s. You can also
          turn on two-factor authentication for extra peace of mind.
        </p>
      </InfoCard>

      <InfoCard title="The idea behind it">
        <p>
          ChessViewer started as something built just for one person — a fast
          way to put together a decent chess diagram without wrestling with
          image editors or paying for software that does too much. Turns out
          other people needed the same thing, so it was made open source and put
          out there for everyone.
        </p>
        <p>
          There is no company or investor behind it. Your data isn&apos;t sold
          to anyone, there are no tracking cookies, and nothing here is paid.
          The code is all on GitHub — read it, run it locally, or send in a
          contribution whenever you want.
        </p>
      </InfoCard>

      <div className={styles.glance}>
        <h3 className={styles.glanceTitle}>At a glance</h3>
        <FactList>
          <FactRow icon={Scale} label="License" value={LICENSE_NAME} />
          <FactRow
            icon={Globe}
            label="Source code"
            value={
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.strongLink}
              >
                GitHub
              </a>
            }
          />
          <FactRow
            icon={Server}
            label="Account & sync"
            value="Optional — your data, your browser"
          />
        </FactList>
      </div>
    </div>
  );
}
