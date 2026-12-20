import { type RefObject, useLayoutEffect } from 'react';

import styles from '@/modules/editor/styles/chess-editor.module.scss';

const TOLERANCE_PX = 0.5;
const MAX_STEPS = 6;

function overflow(panel: HTMLElement): number {
  const target =
    parseFloat(getComputedStyle(panel).minHeight) || panel.clientHeight;
  return panel.scrollHeight - target;
}

export function fitPanel(panel: HTMLElement): number {
  let fit = 0;
  panel.style.setProperty('--panel-fit', '0px');
  for (let step = 0; step < MAX_STEPS; step++) {
    const excess = overflow(panel);
    if (excess <= TOLERANCE_PX) break;
    fit += excess;
    panel.style.setProperty('--panel-fit', `${fit}px`);
  }
  return fit;
}

export function usePanelFit(
  panelRef: RefObject<HTMLElement | null>,
  layoutKey: string
) {
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    fitPanel(panel);
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitPanel(panel));
    });
    observer.observe(panel);
    for (const part of panel.querySelectorAll(`.${styles.editorPanelBody} > *`))
      observer.observe(part);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      panel.style.removeProperty('--panel-fit');
    };
  }, [panelRef, layoutKey]);
}
