import { DEFAULT_DESCRIPTION, SITE_URL } from './seoBase';

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'ChessViewer',
  alternateName: 'chessvision.org',
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/logo512.png`,
    width: 512,
    height: 512
  },
  sameAs: ['https://github.com/chessviewer-org/chess-viewer']
};

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: 'ChessViewer',
  alternateName: ['Chess Diagram Generator', 'chessvision.org'],
  description: DEFAULT_DESCRIPTION,
  publisher: { '@id': `${SITE_URL}/#organization` },
  inLanguage: 'en'
};

export const SOFTWARE_APP_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#app`,
  name: 'ChessViewer',
  alternateName: [
    'Chess Diagram Generator',
    'FEN to Image Converter',
    'Chess Diagram Maker'
  ],
  url: `${SITE_URL}/`,
  applicationCategory: 'MultimediaApplication',
  applicationSubCategory: 'Chess Tool',
  operatingSystem: 'Web, Chrome, Firefox, Safari, Edge',
  browserRequirements: 'Requires a modern web browser with JavaScript enabled',
  description:
    'Professional chess diagram generator — convert FEN notation to high-resolution PNG, JPEG, or SVG images. Interactive board editor, batch export, and print-ready output. Free, open-source, no sign-up required.',
  featureList: [
    'FEN to PNG converter',
    'FEN to SVG converter',
    'Chess diagram generator',
    'Interactive board editor',
    'Batch FEN export',
    'Print-ready DPI output',
    'Custom board colors and piece styles',
    'Privacy-first, no tracking'
  ],
  screenshot: `${SITE_URL}/screenshot-editor.webp`,
  isAccessibleForFree: true,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock'
  },
  publisher: { '@id': `${SITE_URL}/#organization` }
};

export const EXPORT_BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  '@id': `${SITE_URL}/export#breadcrumb`,
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'ChessViewer',
      item: `${SITE_URL}/`
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Export',
      item: `${SITE_URL}/export`
    }
  ]
};

export const ADVANCED_FEN_BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  '@id': `${SITE_URL}/advanced-fen#breadcrumb`,
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'ChessViewer',
      item: `${SITE_URL}/`
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Batch FEN Export',
      item: `${SITE_URL}/advanced-fen`
    }
  ]
};

export const docsBreadcrumbSchema = (path: string, name: string) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  '@id': `${SITE_URL}${path}#breadcrumb`,
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'ChessViewer',
      item: `${SITE_URL}/`
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Handbook',
      item: `${SITE_URL}/docs`
    },
    {
      '@type': 'ListItem',
      position: 3,
      name,
      item: `${SITE_URL}${path}`
    }
  ]
});
