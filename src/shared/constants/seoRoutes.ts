import { DEFAULT_DESCRIPTION, type SeoMeta } from './seoBase';

const ROUTE_SEO: Record<string, SeoMeta> = {
  '/fairy-chess': {
    name: 'Fairy Chess Diagram Editor',
    description:
      'Create 8×8 fairy chess diagrams with neutral pieces, rotated symbols, Popeye pieces and conditions. Import, save, share and export compositions.',
    path: '/fairy-chess'
  },
  '/': {
    name: 'Free Chess Diagram Generator',
    path: '/',
    description: DEFAULT_DESCRIPTION
  },
  '/advanced-fen': {
    name: 'Batch FEN to Image Export',
    path: '/advanced-fen',
    description:
      'Convert up to 10 FEN, Fairy FEN or Popeye positions into chess diagrams. Choose the board style and download print-ready PNG, JPEG or SVG files in one ZIP.'
  },
  '/latex': {
    name: 'LaTeX Studio',
    path: '/latex',
    description:
      'Generate LaTeX for chess diagrams and problem collections. Build complete documents with the skak, chessboard or chess-problem-diagrams packages, add authors, stipulations and solutions, then copy the code or download the .tex file — free, in your browser.'
  },
  '/export': {
    name: 'Export Chess Diagram as PNG, JPEG or SVG',
    path: '/export',
    description:
      'Export a chess diagram as a PNG, JPEG or SVG. Customize the piece set, board colors, print size and resolution from 300 to 1200 DPI.'
  },
  '/docs': {
    name: 'ChessViewer Handbook',
    path: '/docs',
    description:
      'Guides and reference for ChessViewer: edit FEN diagrams, analyze with Stockfish, solve Popeye compositions, export print-ready images, publish with LaTeX and manage your work.'
  },
  '/about': {
    name: 'About',
    path: '/about',
    description:
      'ChessViewer is a free, open-source chess diagram generator at chessvision.org. No tracking, no paywalls — professional FEN-to-image export for players, coaches, and authors.'
  },
  '/fen-history': {
    name: 'FEN History',
    path: '/fen-history',
    description:
      'Browse and reuse your saved FEN positions. Your chess diagram history is stored privately on your device with optional cloud sync — search, filter, and re-export any position.',
    noindex: true
  },
  '/settings': {
    name: 'Settings',
    path: '/settings',
    description: 'Configure your ChessViewer preferences, theme, and account.',
    noindex: true
  },
  '/auth/sign-in': {
    name: 'Sign In',
    path: '/auth/sign-in',
    description:
      'Sign in to your ChessViewer account to sync boards and settings across all your devices.',
    noindex: true
  },
  '/auth/sign-up': {
    name: 'Create Account',
    path: '/auth/sign-up',
    description:
      'Create a free ChessViewer account to save and sync your chess diagrams across devices.',
    noindex: true
  },
  '/auth/forgot-password': {
    name: 'Reset Password',
    path: '/auth/forgot-password',
    description: 'Reset your ChessViewer account password.',
    noindex: true
  },
  '/auth/reset-password': {
    name: 'Set New Password',
    path: '/auth/reset-password',
    description: 'Choose a new password for your ChessViewer account.',
    noindex: true
  },
  '/auth/mfa': {
    name: 'Two-Factor Auth',
    path: '/auth/mfa',
    description:
      'Complete two-factor authentication to access your ChessViewer account.',
    noindex: true
  }
};

export const getRouteSeo = (path: string): SeoMeta =>
  ROUTE_SEO[path] ?? {
    name: 'Page Not Found',
    description: 'The requested ChessViewer page could not be found.',
    noindex: true
  };
