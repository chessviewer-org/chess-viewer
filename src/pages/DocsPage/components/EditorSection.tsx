import {
  Bullets,
  Code,
  type DocSection,
  DocTable,
  Kbd,
  PageLink,
  Steps,
  Term
} from './DocsParts';

export const editorSection: DocSection = {
  intro: (
    <>
      The <PageLink href="/">Standard</PageLink> page turns any chess position
      into a diagram. Set up the position, choose how the board looks, then
      copy, share or export it.
    </>
  ),
  topics: [
    {
      id: 'set-up-a-position',
      title: 'Set up a position',
      body: (
        <>
          <Steps>
            <li>
              <Term>Paste a FEN</Term> into the FEN Notation box. The board
              updates as soon as the FEN is valid; an error explains what is
              wrong otherwise.
            </li>
            <li>
              <Term>Drag pieces</Term> from the White and Black palettes onto
              the board, or click a palette piece and then click a square. Use{' '}
              <Term>Erase</Term> in Board tools to remove pieces.
            </li>
            <li>
              <Term>Use the keyboard</Term>: focus the board, move with the
              arrow keys, press <Kbd>Enter</Kbd> or <Kbd>Space</Kbd> to pick up
              and place a piece, and <Kbd>Delete</Kbd> to remove it.
            </li>
          </Steps>
        </>
      )
    },
    {
      id: 'fen-toolbar',
      title: 'FEN toolbar',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Paste</Term> reads a FEN from your clipboard.
            </li>
            <li>
              <Term>Add</Term> puts the position into the batch on the{' '}
              <PageLink href="/advanced-fen">Advanced</PageLink> page and turns
              green. Press it again to take the position back out.
            </li>
            <li>
              <Term>Save</Term> stores the position in your favourites.
            </li>
            <li>
              <Term>Reset</Term> loads the starting position and{' '}
              <Term>Clear</Term> empties the board.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'board-actions',
      title: 'Board actions',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Undo</Term> and <Term>Redo</Term> step through your changes:{' '}
              <Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd> and <Kbd>Ctrl</Kbd> + <Kbd>Y</Kbd>.
            </li>
            <li>
              <Term>Flip</Term> turns the board so Black is at the bottom:{' '}
              <Kbd>F</Kbd>.
            </li>
            <li>
              <Term>Position Details</Term> sets the side to move, castling
              rights and en passant target. Undo restores the previous settings.
            </li>
            <li>
              <Term>Copy</Term> puts a PNG of the board on your clipboard.
            </li>
            <li>
              <Term>Share</Term> shows the link and underlying notation. The
              recipient loads the position in the matching editor; their board
              style, drawings, history and engine state are separate.
            </li>
            <li>
              <Term>Download</Term> opens the export page with every format and
              size option.
            </li>
            <li>
              Coordinates and a frame are always shown in the editor. Use{' '}
              <Term>Show Coordinates</Term> and <Term>Board Frame</Term> on the
              export page to change the exported diagram.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'board-annotations',
      title: 'Highlights, arrows and the piece counter',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Erase</Term> removes a piece when you activate its square.{' '}
              <Term>Highlight</Term> toggles a square. In <Term>Arrow</Term>{' '}
              mode, drag from start to finish or activate the two squares in
              order. Activate the same squares again to remove the arrow. You
              can also right-drag to draw an arrow without switching tools.
            </li>
            <li>
              <Term>Clear marks</Term> removes all highlights and arrows. These
              marks are editor annotations; the position string, share link and
              board image export do not carry them. For printable colored arrows
              and marks, use the Annotated board in LaTeX .
            </li>
            <li>
              The Board tools counter lists White + Black, then Neutral when
              present. It is useful when checking a diagram against a problem’s
              printed piece count.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'position-actions',
      title: 'Mirror, rotate, shift and reverse colors',
      body: (
        <>
          <DocTable
            head={['Tool', 'Effect on the position']}
            rows={[
              {
                id: 'mirror',
                cells: [
                  'Mirror',
                  'Reflect left–right, up–down, or across either diagonal (a8–h1 or a1–h8).'
                ]
              },
              {
                id: 'rotate',
                cells: [
                  'Rotate',
                  'Move pieces around the board by 90° left, 180°, or 90° right.'
                ]
              },
              {
                id: 'shift',
                cells: [
                  'Shift',
                  'Move the position one square in any of eight directions from White’s perspective. A direction is disabled if a piece or marker would leave the board.'
                ]
              },
              {
                id: 'swap',
                cells: [
                  'Colours → Swap in place',
                  'Exchange White and Black on their current squares; neutral pieces retain their color.'
                ]
              },
              {
                id: 'reverse',
                cells: [
                  'Colours → Reverse colours',
                  'Reflect the ranks and swap colors, so a white piece on a1 becomes black on a8. The side to move changes.'
                ]
              },
              {
                id: 'flip',
                cells: [
                  'Flip',
                  'Change which side you see at the bottom. The position and square names stay the same.'
                ]
              }
            ]}
          />
          <p>
            Position transforms are undoable edits. They clear castling and en
            passant rights; check <Term>Position Details</Term> before analyzing
            the transformed board. If the composition has condition parameters
            or twins that refer to squares, review the text after any transform.
          </p>
        </>
      )
    },
    {
      id: 'free-editing-and-legal-moves',
      title: 'Free editing and enforced moves',
      body: (
        <>
          <p>
            By default the board is for setting up diagrams, including
            intermediate positions that would not be legal during play. Legal
            orthodox moves played in turn are recorded as moves. Out-of-turn or
            illegal edits in free mode change the diagram without spending a
            turn.
          </p>
          <p>
            <Term>Enforce chess rules</Term> limits Standard to legal moves and
            shows available destinations for the selected piece. The same option
            appears beside the board in the editor and in{' '}
            <Term>Engine settings</Term> while Computer analysis is open. Turn
            it off for free editing. See fairy continuations for how enforcement
            behaves in Popeye.
          </p>
        </>
      )
    },
    {
      id: 'keyboard-editing',
      title: 'Keyboard editing',
      body: (
        <>
          <Bullets>
            <li>
              <Kbd>1</Kbd>–<Kbd>6</Kbd>: King, Queen, Rook, Bishop, Knight,
              Pawn. The selected colour is retained.
            </li>
            <li>
              Fairy: <Kbd>7</Kbd> circle, <Kbd>8</Kbd> cross, <Kbd>9</Kbd>{' '}
              square, <Kbd>0</Kbd> triangle.
            </li>
            <li>
              <Kbd>C</Kbd> cycles White/Black (and Neutral in Fairy).{' '}
              <Kbd>Shift</Kbd> + <Kbd>C</Kbd> cycles backwards.
            </li>
            <li>
              Fairy symbols: <Kbd>R</Kbd> rotates clockwise; <Kbd>Shift</Kbd> +{' '}
              <Kbd>R</Kbd> rotates backwards. Named walks retain their identity
              when changing colour.
            </li>
            <li>
              Selection focuses the board. Use arrow keys and <Kbd>Enter</Kbd>{' '}
              to place, <Kbd>Delete</Kbd> to remove, <Kbd>Escape</Kbd> to
              cancel. Shortcuts leave text fields and open menus alone.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'open-a-position-from-a-link',
      title: 'Open a position from a link',
      body: (
        <>
          <p>
            Add a URL-encoded FEN after <Code>#position=</Code> and the editor
            opens it directly, for example{' '}
            <Code>chessvision.org/#position=…</Code>. Share and History use this
            form. Browsers omit the fragment from the HTTP request. Anyone you
            give the full URL to can read the encoded position.
          </p>
        </>
      )
    },
    {
      id: 'database-search',
      title: 'Database search',
      body: (
        <>
          <p>
            Under the board, <Term>Search</Term> looks the position up on
            Lichess or ChessDB. A result can open in a new tab.{' '}
            <Term>Open</Term> for PDB and YACPDB launches the provider for a
            manual search; sign in there if required. Automatic lookups send the
            FEN only on request and may ask for a Cloudflare Turnstile check. A
            fairy position cannot be submitted through this panel.
          </p>
        </>
      )
    }
  ]
};
