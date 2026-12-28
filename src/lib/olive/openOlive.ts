import { isPopeye } from 'problemist/popeye';

import type { OliveProblem } from './readOlive';

const FILE_NAME = /\.olv$/i;
const DOCUMENT =
  /^(?:---(?:\s|$)|[ \t]*["']?(?:algebraic|authors|stipulation)["']?[ \t]*:)/m;

const isOlive = (name: string, text: string) =>
  FILE_NAME.test(name) || (DOCUMENT.test(text) && !isPopeye(text.trim()));

export async function openOlive(
  name: string,
  text: string
): Promise<OliveProblem[] | null> {
  if (!isOlive(name, text)) return null;
  const { readOlive } = await import('./readOlive');
  return readOlive(text);
}
