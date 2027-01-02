export const DARK_SQUARES_PATH = Array.from({ length: 32 }, (_, index) => {
  const row = Math.floor(index / 4);
  const col = 2 * (index % 4) + (row % 2 ? 0 : 1);
  return `M${col},${row}h1v1h-1z`;
}).join('');
