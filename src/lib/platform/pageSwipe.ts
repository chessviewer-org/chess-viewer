interface Point {
  x: number;
  y: number;
}

/** A deliberate horizontal swipe changes one page; scrolling and taps do not. */
export function pageSwipe(start: Point, end: Point): -1 | 0 | 1 {
  const x = end.x - start.x;
  const y = end.y - start.y;
  if (Math.abs(x) < 40 || Math.abs(y) >= Math.abs(x)) return 0;
  return x < 0 ? 1 : -1;
}
