interface Point {
  x: number;
  y: number;
}

const SWIPE_DISTANCE = 40;

export function pageSwipe(start: Point, end: Point): -1 | 0 | 1 {
  const x = end.x - start.x;
  const y = end.y - start.y;
  if (Math.abs(y) >= Math.abs(x)) return 0;
  if (x <= -SWIPE_DISTANCE) return 1;
  return x >= SWIPE_DISTANCE ? -1 : 0;
}
