import { useLayoutEffect, useRef } from 'react';

import styles from '@/components/interactions/Editor/styles/chess-editor.module.scss';

export function usePanelCloseMotion(analysisOpen: boolean, closing: boolean) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closingHeight = useRef<number>(0);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (analysisOpen) {
      closingHeight.current = closing
        ? panel.getBoundingClientRect().height
        : 0;
      return;
    }
    const from = closingHeight.current;
    closingHeight.current = 0;
    const to = panel.getBoundingClientRect().height;
    if (!from) return;

    const timing = { duration: 180, easing: 'ease-out' };
    const search = panel.querySelector<HTMLElement>(
      `.${styles.editorDbSearch}`
    );
    const fade = search?.getClientRects().length
      ? search.animate([{ opacity: 0 }, { opacity: 1 }], timing)
      : undefined;
    // Ease the height of the stacked panel so content below it moves gradually.
    const resize =
      Math.abs(from - to) >= 1
        ? panel.animate(
            [
              { height: `${from}px`, overflow: 'clip' },
              { height: `${to}px`, overflow: 'clip' }
            ],
            timing
          )
        : undefined;
    return () => {
      fade?.cancel();
      resize?.cancel();
    };
  }, [analysisOpen, closing]);

  return panelRef;
}
