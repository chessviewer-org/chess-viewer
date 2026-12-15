import { type ReactNode } from 'react';

import { HelpCircle } from '@/assets/icons';
import {
  FAQItem,
  Lead,
  SectionHeading
} from '@/components/layout/Sidebar/SectionParts';
import styles from '@/pages/AboutPage/styles/about.module.scss';
import {
  CONTACT_EMAIL,
  REPO_ISSUES_URL
} from '@/shared/constants/projectLinks';

// Constants
const FAQS: Array<{ q: string; a: ReactNode }> = [
  {
    q: 'What does ChessViewer actually do?',
    a: 'Build a chess position, style it, and export it for print or screen. You can also analyse standard positions with Stockfish or solve fairy chess compositions with Popeye, directly in your browser.'
  },
  {
    q: 'Do I need to sign up to use it?',
    a: 'Not at all. Every feature works perfectly without an account. The positions you build, your search history, and your style settings are saved right on your own device (in your browser). You only need an account if you want that same data to follow you across devices — say, both your computer and your phone.'
  },
  {
    q: 'Is it really completely free?',
    a: 'Yes, all the way through. No "trial version", no "Premium feature", no ads cluttering the screen. Every single feature is completely free for everyone. ChessViewer is open source and all the code is on GitHub.'
  },
  {
    q: 'What formats and sizes can I download images in?',
    a: 'PNG, JPEG, and SVG. For PNG and JPEG you can even set the physical size in centimeters and push the quality up to 1200 DPI, print-shop level. That way your diagram looks sharp as glass whether it’s on screen or printed on paper. You can also copy it straight to the clipboard instead of downloading.'
  },
  {
    q: 'How do I add a position to the board?',
    a: 'Two easy ways: either grab pieces from the palette and drag them onto the board, or paste a FEN string you already have into the box on screen. ChessViewer checks it as you paste and shows the position as soon as it is valid; if something is wrong, it tells you what.'
  },
  {
    q: 'Can I download several different positions at once (bulk export)?',
    a: 'Yes! Head to the Advanced page for that. Paste in up to 10 FEN strings, pick a style, and you get every image back in a single ZIP file. You can also send the whole batch to LaTeX Studio for a book or a course.'
  },
  {
    q: 'Can I use the images I make for commercial work?',
    a: (
      <>
        ChessViewer and all its features are free to use. The position and
        annotations you create are yours; exported images also contain piece
        artwork with its own terms. CC BY 4.0 permits commercial use with
        attribution. CC BY-NC-SA 4.0 permits noncommercial use, but commercial
        use needs separate permission. Check the{' '}
        <a href="/piece/ATTRIBUTION.md" className={styles.inlineLink}>
          piece-set licenses
        </a>{' '}
        before publishing.
      </>
    )
  },
  {
    q: 'Why does the site slow down on very large images?',
    a: "A 1200 DPI image is a heavy computation that demands a lot from your computer's memory (RAM) and processor. The export pauses between steps so the page stays responsive, and you can pause or cancel it, but large images still take a moment. If your browser is struggling, try dropping the quality or the board size a notch."
  },
  {
    q: 'Which browsers does it support?',
    a: 'Current versions of Chrome, Edge, Firefox and Safari are supported. Safari and phones limit how large an image canvas can be, so very large exports are scaled down to fit there; for heavy print jobs, desktop Chrome, Edge or Firefox gives you the most headroom.'
  },
  {
    q: 'Can I install ChessViewer as an app on my computer or phone?',
    a: 'Use your browser’s “Add to home screen” or “Install page as app” option when available. An internet connection is required to load the site; diagrams are edited locally in your browser.'
  },
  {
    q: 'What is a FEN string?',
    a: 'FEN (Forsyth-Edwards Notation) is the standard format that packs any chess position into a single short line of text that computers and programs can understand. It records where every piece sits, whose turn it is, and a few other small details. A position looks something like this: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1". Every chess site and database out there supports the FEN format.'
  }
];

export function FaqSection() {
  return (
    <div className={styles.section}>
      <div className={styles.intro}>
        <SectionHeading icon={HelpCircle} title="Frequently Asked Questions" />
        <Lead>
          Answers to the most common questions about ChessViewer. If your
          question is not here, ask in{' '}
          <a
            href={REPO_ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.strongLink}
          >
            GitHub issues
          </a>{' '}
          or email{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className={styles.strongLink}>
            {CONTACT_EMAIL}
          </a>
          .
        </Lead>
      </div>

      <div className={styles.faqList}>
        {FAQS.map((item) => (
          <FAQItem key={item.q} q={item.q} a={item.a} />
        ))}
      </div>
    </div>
  );
}
