export const SITE_URL = 'https://chessvision.org';

export const SITE_NAME = 'ChessViewer';

export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;
export const DEFAULT_OG_IMAGE_ALT =
  'ChessViewer: chess diagram editor and export';

export const TITLE_SEPARATOR = ' • ';

export const DEFAULT_DESCRIPTION =
  'Free chess diagram generator — convert FEN to PNG, JPEG, or SVG in seconds. Professional-quality chess diagrams for books, articles, and social media. No sign-up required.';

export interface SeoMeta {
  name?: string;
  description?: string;
  path?: string;
  image?: string;
  noindex?: boolean;
  schema?: Record<string, unknown> | Record<string, unknown>[];
}
