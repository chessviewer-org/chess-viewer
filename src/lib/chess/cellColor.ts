import { parseCellCode, parseNamedCell } from 'problemist/fairy';

type CellColor = 'w' | 'b' | 'n';

export const cellColor = (cell: string): CellColor =>
  (parseNamedCell(cell) ?? parseCellCode(cell))?.color ??
  (cell === cell.toUpperCase() ? 'w' : 'b');
