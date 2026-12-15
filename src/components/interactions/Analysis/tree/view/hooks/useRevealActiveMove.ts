import { type RefObject, useLayoutEffect } from 'react';

export function useRevealActiveMove(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  current: number
) {
  useLayoutEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;
    const reveal = () => {
      if (current === 0) {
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
      if (move.top < region.top) container.scrollTop = Math.max(0, selectedTop);
      else if (move.bottom > region.bottom) {
        const minimumTop = offset + move.bottom - region.bottom;
        container.scrollTop =
          anchors.find((top) => top >= minimumTop && top <= selectedTop) ??
          selectedTop;
      } else {
        // A breakpoint can change row heights while retaining the old pixel offset.
        const maximumTop = container.scrollHeight - container.clientHeight;
        const nextRow = anchors.find(
          (top) => top >= offset - 1 && top <= selectedTop && top <= maximumTop
        );
        const minimumTop = offset + move.bottom - region.bottom;
        const previousRow = anchors
          .slice()
          .reverse()
          .find((top) => top <= offset && top >= minimumTop);
        // If all moves fit, the next row can exceed the scroll limit. Align up
        // instead of letting the browser clamp it to a partially visible row.
        const alignedTop = nextRow ?? previousRow;
        if (alignedTop !== undefined)
          container.scrollTop = Math.max(0, alignedTop);
      }
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, active, current]);
}
