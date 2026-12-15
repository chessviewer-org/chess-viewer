import { type RefObject, useLayoutEffect, useState } from 'react';

export function useGridColumns(
  ref: RefObject<HTMLElement | null>,
  initial = 8
) {
  const [columns, setColumns] = useState(initial);

  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    let previousWidth = 0;
    let previousHeight = 0;
    const measure = (width: number, height: number) => {
      if (!width || (width === previousWidth && height === previousHeight))
        return;
      previousWidth = width;
      previousHeight = height;
      setColumns(getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    };
    measure(grid.clientWidth, grid.clientHeight);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measure(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(grid);
    return () => observer.disconnect();
  }, [ref]);

  return columns;
}
