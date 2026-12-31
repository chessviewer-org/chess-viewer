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

function isFitted(panel: HTMLElement): boolean {
  const fit = parseFloat(panel.style.getPropertyValue('--panel-fit')) || 0;
  return fit === 0 && overflow(panel) <= TOLERANCE_PX;
}

export function usePanelFit(
  panelRef: RefObject<HTMLElement | null>,
  layoutKey: string
) {
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    let fitted: number | undefined;
    let arriving: boolean;
    let frame = 0;
    const watch = () => {
      arriving = true;
      observer.observe(panel);
      for (const part of panel.querySelectorAll(
        `.${styles.editorPanelBody} > *`
      ))
        observer.observe(part);
    };
    const settle = () => {
      if (fitted !== undefined || !isFitted(panel)) fitPanel(panel);
      fitted = overflow(panel);
    };
    const observer = new ResizeObserver(() => {
      const first = arriving;
      arriving = false;
      if (first && fitted !== undefined && overflow(panel) === fitted) return;
      observer.disconnect();
      if (fitted === undefined) {
        settle();
        frame = requestAnimationFrame(watch);
        return;
      }
      frame = requestAnimationFrame(() => {
        settle();
        watch();
      });
    });
    watch();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      panel.style.removeProperty('--panel-fit');
    };
  }, [panelRef, layoutKey]);
}
