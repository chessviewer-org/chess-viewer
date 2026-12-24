import { DEFAULT_DESCRIPTION, type SeoMeta } from './seoBase';

const ROUTE_SEO: Record<string, SeoMeta> = {
  '/fairy-chess': {
    name: 'Fairy Chess Board Editor and Diagram Maker',
    description:
      'Free fairy chess board editor with neutral pieces, rotated symbols and Popeye conditions. Solve compositions and export print-ready diagrams.',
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
      'Convert up to 10 FEN, Fairy FEN or Popeye positions into chess diagrams at once. Download print-ready PNG, JPEG or SVG files in one ZIP.'
  },
  '/latex': {
    name: 'LaTeX Chess Diagram Generator',
    path: '/latex',
    description:
      'Generate LaTeX chess diagrams and problem collections with skak, chessboard or chess-problem-diagrams. Copy the code or download the .tex file.'
  },
  '/export': {
    name: 'Export Chess Diagram as PNG, JPEG or SVG',
    path: '/export',
    description:
      'Export a chess diagram as PNG, JPEG or SVG. Customize the piece set, board colors, print size and resolution from 300 to 1200 DPI.'
  },
  '/docs': {
    name: 'Chess Diagram Handbook',
    path: '/docs',
    description:
      'Learn to edit FEN diagrams, analyze with Stockfish, solve Popeye compositions, export print-ready images and publish with LaTeX.'
  },
  '/docs/editor': {
    name: 'How to Make a Chess Diagram',
    path: '/docs/editor',
    description:
      'Set up a position by hand or from FEN, style the board, then copy, share or export the chess diagram. A guide to the ChessViewer editor.'
  },
  '/docs/engines': {
    name: 'Stockfish and Popeye Analysis',
    path: '/docs/engines',
    description:
      'Analyze chess positions with Stockfish and solve fairy chess problems with Popeye in your browser. How to run, pause and read a search.'
  },
  '/docs/fairy-chess': {
    name: 'Fairy Chess Editor Guide',
    path: '/docs/fairy-chess',
    description:
      'Build fairy chess diagrams with neutral and rotated pieces, 162 named walks, stipulations, conditions and options, then solve them with Popeye.'
  },
  '/docs/export': {
    name: 'Chess Diagram Export Guide',
    path: '/docs/export',
    description:
      'Export a chess diagram as PNG, JPEG or SVG. How print size, DPI, board style and file names work in ChessViewer.'
  },
  '/docs/batch': {
    name: 'Batch FEN Export Guide',
    path: '/docs/batch',
    description:
      'Export up to 10 chess positions in one job with shared or individual settings, and download the images for a worksheet or article as a ZIP.'
  },
  '/docs/latex': {
    name: 'LaTeX Chess Diagrams Guide',
    path: '/docs/latex',
    description:
      'Turn up to 100 chess positions into LaTeX for books, bulletins and problem collections. Compile the source with pdfLaTeX or on Overleaf.'
  },
  '/docs/history': {
    name: 'History and Favorites',
    path: '/docs/history',
    description:
      'Find, reload and organize the chess positions you worked with, and keep your favorites and backups in ChessViewer.'
  },
  '/docs/settings': {
    name: 'Settings and Account Guide',
    path: '/docs/settings',
    description:
      'Manage ChessViewer preferences, board style, stored data, account sync and security settings.'
  },
  '/docs/notation': {
    name: 'FEN, Fairy FEN and Popeye Notation',
    path: '/docs/notation',
    description:
      'How FEN describes a chess position, how Fairy FEN adds visual symbols, and how Popeye input stores a full composition with rules and credits.'
  },
  '/docs/shortcuts': {
    name: 'Keyboard Shortcuts and Touch Controls',
    path: '/docs/shortcuts',
    description:
      'Every ChessViewer editor works without a mouse. Keyboard shortcuts and touch controls for editing chess diagrams.'
  },
  '/docs/troubleshooting': {
    name: 'Troubleshooting',
    path: '/docs/troubleshooting',
    description:
      'Fix common ChessViewer problems with the board, engines and exports. Find a solution by what you see on screen.'
  },
  '/about': {
    name: 'About',
    path: '/about',
    description:
      'ChessViewer is a free, open-source chess diagram generator for players, coaches and authors. No tracking, no ads and no paywalls.'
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
