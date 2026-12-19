import { Code, type DocRow } from './DocsParts';

export const LAYOUTS: readonly DocRow[] = [
  {
    id: 'classic-board',
    cells: [
      'Classic board',
      <Code key="code-1">skak</Code>,
      'Plain diagrams with coordinates.'
    ]
  },
  {
    id: 'annotated-board',
    cells: [
      'Annotated board',
      <Code key="code-2">chessboard</Code>,
      'Arrows, highlights, circles, coordinates and side to move.'
    ]
  },
  {
    id: 'problem-diagram',
    cells: [
      'Problem diagram',
      <Code key="code-3">diagram</Code>,
      'Hatched problem-book boards with author, source, award, stipulation and piece count. The only layout for fairy positions.'
    ]
  }
];

export const CAPTIONS: readonly DocRow[] = [
  {
    id: 'problem',
    cells: [
      'Problem',
      'Number and credits above; (white+black) bottom-left, stipulation bottom-right.'
    ]
  },
  {
    id: 'study',
    cells: [
      'Study',
      'Number and credits above; stipulation and piece count centred below.'
    ]
  },
  {
    id: 'game',
    cells: [
      'Game',
      'White, Black, event and date above; caption and side to move below.'
    ]
  },
  {
    id: 'plain',
    cells: ['Plain', 'Only the number above and the stipulation below.']
  },
  { id: 'classic', cells: ['Classic', 'Everything stacked under the board.'] }
];

export const OUTPUTS: readonly DocRow[] = [
  {
    id: 'document',
    cells: [
      'Document',
      'A complete .tex file from \\documentclass to \\end{document}. Compiles as it is.'
    ]
  },
  {
    id: 'snippet',
    cells: [
      'Snippet',
      'Only the \\usepackage line and the diagrams, to paste into your own document.'
    ]
  },
  {
    id: 'figure',
    cells: [
      'Figure',
      'A standalone document cropped to the diagrams, for a PDF figure.'
    ]
  }
];
