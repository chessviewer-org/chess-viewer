import { type RefObject, useLayoutEffect } from 'react';

export function useRevealActiveMove(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  current: number,
  start: number
) {
  useLayoutEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;
    const reveal = () => {
      if (current === start) {
        container.scrollTop = 0;
        return;
      }
      const activeMove = container.querySelector<HTMLElement>(
        `[data-analysis-node="${current}"]`
      );
      if (!activeMove) return;
      const region = container.getBoundingClientRect();
      const move = activeMove.getBoundingClientRect();
      const offset = container.scrollTop;
      const selectedTop = offset + move.top - region.top;
      const anchors = [
        ...container.querySelectorAll<HTMLElement>('[data-analysis-node]')
      ]
        .map(
          (element) => offset + element.getBoundingClientRect().top - region.top
        )
        .sort((a, b) => a - b);
      const minimumTop = offset + move.bottom - region.bottom;
      if (move.top < region.top) container.scrollTop = Math.max(0, selectedTop);
      else if (move.bottom > region.bottom) {
        const nearest = anchors.find((top) => top >= minimumTop) ?? selectedTop;
        container.scrollTop = Math.min(nearest, selectedTop);
      } else {
        const maximumTop = container.scrollHeight - container.clientHeight;
        const rows = anchors.filter(
          (top) => top >= minimumTop && top <= maximumTop
        );
        container.scrollTop =
          rows.find((top) => top >= offset - 1) ?? rows.at(-1) ?? offset;
      }
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, active, current, start]);
}
