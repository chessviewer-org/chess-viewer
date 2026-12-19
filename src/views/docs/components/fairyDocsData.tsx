import { Code, type DocRow } from './DocsParts';

export const NOTATION: readonly DocRow[] = [
  { id: 'white-bishop', cells: ['White bishop', <Code key="code-1">B</Code>] },
  { id: 'black-bishop', cells: ['Black bishop', <Code key="code-2">b</Code>] },
  {
    id: 'neutral-bishop',
    cells: [
      'Neutral bishop',
      <>
        <Code>-B</Code> or <Code>-b</Code>
      </>
    ]
  },
  {
    id: 'white-bishop-turned-90',
    cells: ['White bishop, turned 90°', <Code key="code-3">*1B</Code>]
  },
  {
    id: 'black-queen-turned-270',
    cells: ['Black queen, turned 270°', <Code key="code-4">*3q</Code>]
  },
  {
    id: 'neutral-rook-turned-180',
    cells: [
      'Neutral rook, turned 180°',
      <>
        <Code>-*2R</Code> or <Code>-*2r</Code>
      </>
    ]
  },
  {
    id: 'grasshopper-inverted-queen',
    cells: ['Grasshopper (inverted queen)', <Code key="code-5">*2Q</Code>]
  },
  {
    id: 'nightrider-inverted-knight',
    cells: ['Nightrider (inverted knight)', <Code key="code-6">*2N</Code>]
  }
];

export const POPEYE_EXAMPLE = `BeginProblem
Stipulation h#2
Condition Circe
Pieces White Ke1 Ge4
Pieces Black Ke8 Ne5
Pieces Neutral PAa4
EndProblem`;
