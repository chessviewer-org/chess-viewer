import { t } from '@/lib/language/translate';
import { usableFen } from '@/modules/latex/project/fenCheck';

type ClipboardFenResult =
  | { ok: true; fen: string }
  | { ok: false; reason: string };

export async function readFenFromClipboard(): Promise<ClipboardFenResult> {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    return usableFen(text) === null
      ? { ok: false, reason: t('The clipboard does not contain a valid FEN.') }
      : { ok: true, fen: text };
  } catch {
    return {
      ok: false,
      reason: t('The browser blocked access to the clipboard.')
    };
  }
}
