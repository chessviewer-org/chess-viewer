import styles from '@/pages/DocsPage/styles/docs.module.scss';

import { Bullets, Code, type DocSection, DocTable, Term } from './DocsParts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const EP = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2';
const FAIRY = '4k3/8/8/4-*2Q3/8/8/8/4K3 w - - 0 1';

export const notationSection: DocSection = {
  intro: (
    <>
      Use FEN to describe an orthodox position, Fairy FEN to add visual symbols,
      and Popeye input to preserve a full composition with rules and credits.
    </>
  ),
  topics: [
    {
      id: 'fen-fields',
      title: 'The six FEN fields',
      body: (
        <>
          <pre className={styles.codeBlock}>{START}</pre>
          <DocTable
            head={['Field', 'What to enter']}
            rows={[
              {
                id: 'pieces',
                cells: [
                  '1. Placement',
                  'Eight ranks separated by /, from rank 8 to rank 1. Read each rank from file a to h. Digits 1–8 represent consecutive empty squares.'
                ]
              },
              {
                id: 'turn',
                cells: ['2. Side to move', <Code key="turn">w / b</Code>]
              },
              {
                id: 'castling',
                cells: [
                  '3. Castling',
                  'K and Q are White’s kingside and queenside rights; k and q are Black’s. Use - for none.'
                ]
              },
              {
                id: 'ep',
                cells: [
                  '4. En passant',
                  'The target square on rank 3 or 6, or - for none. The target is the square passed over, not the pawn’s current square.'
                ]
              },
              {
                id: 'clock',
                cells: [
                  '5. Halfmove clock',
                  'Plies since a capture or pawn move; begins at 0.'
                ]
              },
              {
                id: 'number',
                cells: [
                  '6. Fullmove number',
                  'Begins at 1 and increments after Black’s move.'
                ]
              }
            ]}
          />
          <p>
            Use <Code>K Q R B N P</Code> for White and <Code>k q r b n p</Code>{' '}
            for Black. Placement alone is accepted for diagrams, with{' '}
            <Code>w - - 0 1</Code> filled in. When supplying metadata, supply
            all six fields. The board editor accepts positions for illustration
            even when the engine cannot analyze them as a legal game position.
          </p>
        </>
      )
    },
    {
      id: 'worked-examples',
      title: 'Worked examples',
      body: (
        <>
          <p>
            In this en passant example, White’s pawn is on e5, Black’s is on d5
            after a two-square move, and White can capture on d6. Paste the same
            line in the editor to inspect the fields.
          </p>
          <pre className={styles.codeBlock}>{EP}</pre>
          <p>
            In this Fairy FEN example, the <Code>-*2Q</Code> token is one
            square: a neutral queen glyph rotated 180° on e5. It carries no
            movement rule.
          </p>
          <pre className={styles.codeBlock}>{FAIRY}</pre>
        </>
      )
    },
    {
      id: 'choose-notation',
      title: 'FEN, Fairy FEN, Popeye and PGN',
      body: (
        <>
          <DocTable
            head={['Format', 'What it preserves', 'Where to use it']}
            rows={[
              {
                id: 'fen',
                cells: [
                  'FEN',
                  'One orthodox position and its move metadata.',
                  'Standard, History, image export, batch, LaTeX.'
                ]
              },
              {
                id: 'ffen',
                cells: [
                  'Fairy FEN',
                  'One position with neutral, rotated or marker glyphs.',
                  'Fairy Chess Studio, History, image export, batch, LaTeX with the fairy layout.'
                ]
              },
              {
                id: 'popeye',
                cells: [
                  'Popeye .inp',
                  'Problem rules, named walks, attributes, twins, and credits alongside the position.',
                  'Fairy Chess Studio/Popeye and supported diagram importers.'
                ]
              },
              {
                id: 'pgn',
                cells: [
                  'PGN',
                  'A sequence of chess moves and optional variations/annotations.',
                  'Download from Stockfish analysis. The FEN field expects a position string, not PGN.'
                ]
              }
            ]}
          />
          <p>
            ChessViewer’s Fairy FEN is a diagram notation. Fairy-Stockfish’s
            variant FEN uses a different convention; arbitrary variant letters
            do not define a named piece here.
          </p>
        </>
      )
    },
    {
      id: 'input-limits',
      title: 'Validation and input limits',
      body: (
        <>
          <Bullets>
            <li>
              Each rank must add up to eight squares. Check for seven slashes
              and the correct letter case.
            </li>
            <li>
              Side to move must be <Code>w</Code> or <Code>b</Code>. Castling
              flags cannot repeat; en passant accepts <Code>-</Code> or a file
              from a to h followed by 3 or 6.
            </li>
            <li>
              The halfmove clock is a nonnegative integer. The fullmove number
              must be at least 1.
            </li>
            <li>
              Position limits are 93 characters for FEN, 285 for Fairy FEN and
              32,768 for an individual Popeye problem. The <Term>Import</Term>{' '}
              buttons have separate file size limits.
            </li>
          </Bullets>
          <p>
            In a Popeye <Code>Pieces</Code> declaration use <Code>S</Code> for
            the knight and <Code>N</Code> for the Nightrider. In ordinary FEN or
            Fairy FEN the knight is <Code>N</Code>. See Popeye files for an
            importable example.
          </p>
        </>
      )
    }
  ]
};
