import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

function pageHeading() {
  return screen
    .getAllByRole('heading')
    .filter((heading) => heading.localName === 'h1')
    .map((heading) => heading.textContent);
}

function sectionHeadings() {
  return screen
    .getAllByRole('heading')
    .filter((heading) => heading.localName !== 'h1')
    .map((heading) => heading.textContent);
}

const ROUTES = [
  [
    '/',
    'Free Chess Diagram Generator',
    'Free Chess Diagram Generator — FEN to PNG, JPEG & SVG'
  ],
  ['/fairy-chess', 'Fairy Chess Diagram Editor', 'Fairy Chess Studio'],
  ['/about', 'About', 'About ChessViewer'],
  ['/docs', 'ChessViewer Handbook', 'ChessViewer handbook'],
  [
    '/export',
    'Export Chess Diagram as PNG, JPEG or SVG',
    'Export Chess Diagram'
  ],
  ['/settings', 'Settings', 'Settings'],
  ['/fen-history', 'FEN History', 'FEN History'],
  ['/advanced-fen', 'Batch FEN to Image Export', 'Batch Export'],
  ['/latex', 'LaTeX Studio', 'LaTeX Studio'],
  ['/auth/sign-in', 'Sign In', 'Welcome back'],
  ['/auth/sign-up', 'Create Account', 'Create your account'],
  ['/auth/forgot-password', 'Reset Password', 'Reset your password'],
  ['/auth/reset-password', 'Set New Password', 'Link invalid or expired'],
  ['/auth/mfa', 'Two-Factor Auth', 'Two-Factor Authentication'],
  ['/nowhere', 'Page Not Found', 'Page not found']
] as const;

describe('every route', () => {
  for (const [path, title, heading] of ROUTES)
    test(`${path} renders its page inside the shell`, async () => {
      await visit(path);
      assert.equal(document.title, `ChessViewer • ${title}`);
      assert.deepEqual(pageHeading(), [heading]);
      assert.equal(
        screen.getByRole('navigation', { name: 'Main navigation' }).localName,
        'nav'
      );
    });
});

const SECTIONS = {
  '/about': [
    ['About ChessViewer', 'Why does this exist?'],
    ['Changelog', 'Features'],
    ['Privacy', 'No tracking cookies, no ads'],
    ['FAQ', 'Frequently Asked Questions'],
    ['Contact', 'Found a bug or have a new idea?'],
    ['Contribute', 'License'],
    ['Donate', 'Why do we take donations?'],
    ['Thanks', 'Thanks']
  ],
  '/settings': [
    ['Account', 'Cloud Synchronization'],
    ['Appearance & Accessibility', 'Color vision'],
    ['Board Style', 'Square colours'],
    ['Data Management', 'Storage used on this browser']
  ],
  '/export': [['Export Settings', 'Quality']],
  '/fairy-chess': [['Problem', 'Publication']],
  '/latex': [
    ['Document', 'Layout'],
    ['Export', 'Export']
  ]
} as const;

describe('section tabs', () => {
  for (const [path, sections] of Object.entries(SECTIONS))
    test(`${path} switches to each section and shows its content`, async () => {
      await visit(path);
      for (const [tab, heading] of sections) {
        const control = screen.getByRole('tab', { name: tab });
        user.click(control);
        await settle(30);
        assert.equal(control.getAttribute('aria-selected'), 'true', tab);
        assert.ok(
          sectionHeadings().includes(heading),
          `${tab} shows "${heading}" in ${JSON.stringify(sectionHeadings())}`
        );
      }
    });
});
