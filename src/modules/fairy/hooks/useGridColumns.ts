import { type RefObject, useLayoutEffect, useState } from 'react';

export function useGridColumns(
  ref: RefObject<HTMLElement | null>,
  initial = 8
) {
  const [columns, setColumns] = useState(initial);

  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    let measured = '';
    const measure = (width: number, height: number) => {
      const size = `${width}x${height}`;
      if (!width || size === measured) return;
      measured = size;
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
