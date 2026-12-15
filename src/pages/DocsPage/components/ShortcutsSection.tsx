import {
  Bullets,
  type DocRow,
  type DocSection,
  DocTable,
  Kbd,
  PageLink
} from './DocsParts';

const EDITOR: readonly DocRow[] = [
  {
    id: 'undo',
    cells: [
      <>
        <Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd>
      </>,
      'Undo'
    ]
  },
  {
    id: 'redo',
    cells: [
      <>
        <Kbd>Ctrl</Kbd> + <Kbd>Y</Kbd> or <Kbd>Ctrl</Kbd> + <Kbd>Shift</Kbd> +{' '}
        <Kbd>Z</Kbd>
      </>,
      'Redo'
    ]
  },
  { id: 'f', cells: [<Kbd key="kbd-1">F</Kbd>, 'Flip the board'] },
  {
    id: 'delete',
    cells: [
      <>
        <Kbd>Delete</Kbd> or <Kbd>Backspace</Kbd>
      </>,
      'Remove the selected piece'
    ]
  },
  {
    id: 'esc',
    cells: [
      <Kbd key="kbd-2">Esc</Kbd>,
      'Cancel the current selection or close a dialog'
    ]
  }
];

const BOARD: readonly DocRow[] = [
  { id: 'tab', cells: [<Kbd key="kbd-3">Tab</Kbd>, 'Move focus to the board'] },
  {
    id: 'arrow-keys',
    cells: ['Arrow keys', 'Move the cursor between squares']
  },
  {
    id: 'enter',
    cells: [
      <>
        <Kbd>Enter</Kbd> or <Kbd>Space</Kbd>
      </>,
      'Pick up the piece under the cursor, then place it'
    ]
  },
  {
    id: 'remove',
    cells: [
      <>
        <Kbd>Delete</Kbd> or <Kbd>Backspace</Kbd>
      </>,
      'Remove the piece under the cursor'
    ]
  },
  {
    id: 'cancel',
    cells: [<Kbd key="kbd-4">Esc</Kbd>, 'Put a picked-up piece back']
  }
];

export const shortcutsSection: DocSection = {
  intro: (
    <>
      Every editor works without a mouse. On macOS use <Kbd>Cmd</Kbd> where the
      table says <Kbd>Ctrl</Kbd>. Shortcuts are ignored while you type in a text
      field.
    </>
  ),
  topics: [
    {
      id: 'editor',
      title: 'Editor',
      body: (
        <>
          <DocTable head={['Keys', 'Action']} rows={EDITOR} />
        </>
      )
    },
    {
      id: 'board',
      title: 'Board',
      body: (
        <>
          <DocTable head={['Keys', 'Action']} rows={BOARD} />
          <p>
            A screen reader announces the full position and every change. A
            palette piece can be picked up with <Kbd>Enter</Kbd> and placed on
            the board with the same keys.
          </p>
        </>
      )
    },
    {
      id: 'palette',
      title: 'Palette shortcuts',
      body: (
        <>
          <DocTable
            head={['Keys', 'Action']}
            rows={[
              {
                id: 'orthodox',
                cells: [
                  '1–6',
                  'Choose king, queen, rook, bishop, knight, pawn. The current color is retained.'
                ]
              },
              {
                id: 'markers',
                cells: [
                  '7–0 in Fairy',
                  'Choose circle, cross, square, triangle (7, 8, 9, 0). Asterisk and dame are in the palette.'
                ]
              },
              {
                id: 'color',
                cells: [
                  'C / Shift+C',
                  'Cycle color forward / backward. Fairy also includes Neutral.'
                ]
              },
              {
                id: 'rotate',
                cells: [
                  'R / Shift+R in Fairy',
                  'Rotate the selected symbol clockwise / counterclockwise.'
                ]
              },
              {
                id: 'menu',
                cells: [
                  'Shift+F10 on a move',
                  'Open the move’s variation and annotation menu.'
                ]
              }
            ]}
          />
          <p>
            A palette shortcut moves focus to the board. Use the arrow keys and
            Enter or Space to place the selected piece.
          </p>
        </>
      )
    },
    {
      id: 'touch-and-pointer',
      title: 'Touch, pointer and keyboard alternatives',
      body: (
        <>
          <Bullets>
            <li>
              Tap or click a palette piece and then a square. To move something
              already on the board, activate it, then activate its destination.
              Activate the source again to cancel. Selecting a palette piece
              allows repeated placement.
            </li>
            <li>
              Use Highlight or Arrow mode with clicks, taps, or keyboard
              activation. Dragging is optional for both placing pieces and
              drawing arrows.
            </li>
            <li>
              Use Tab to step between controls and Shift+Tab to go back. The
              board itself is a single tab stop; arrows then move between
              squares in the displayed orientation. Standard page scrolling
              resumes when focus leaves the board or other arrow-controlled
              inputs.
            </li>
            <li>
              Use Escape to close a dialog or exit a board tool. Dialog focus
              returns to the control you used to open it. See{' '}
              <PageLink href="/settings?tab=appearance">
                Appearance &amp; Accessibility
              </PageLink>{' '}
              for contrast, motion and touch sensitivity.
            </li>
          </Bullets>
        </>
      )
    }
  ]
};
