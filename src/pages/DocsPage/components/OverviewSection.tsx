import {
  Bullets,
  type DocRow,
  type DocSection,
  DocTable,
  PageLink,
  Steps,
  Term
} from './DocsParts';

const WORKSPACES: readonly DocRow[] = [
  {
    id: 'standard',
    cells: [
      <PageLink key="pagelink-1" href="/">
        Standard
      </PageLink>,
      'Orthodox positions from FEN or by hand',
      'PNG, JPEG, SVG, share link'
    ]
  },
  {
    id: 'fairy',
    cells: [
      <PageLink key="pagelink-2" href="/fairy-chess">
        Fairy Chess Studio
      </PageLink>,
      'Neutral and rotated symbols, 162 named walks, all Popeye conditions and options, Popeye solving',
      'PNG, JPEG, SVG with legend, Popeye .inp'
    ]
  },
  {
    id: 'latex',
    cells: [
      <PageLink key="pagelink-3" href="/latex">
        LaTeX
      </PageLink>,
      'Up to 100 diagrams with credits, stipulations and solutions',
      '.tex for skak, chessboard or diagram'
    ]
  },
  {
    id: 'export',
    cells: [
      <PageLink key="export" href="/export">
        Export Chess Diagram
      </PageLink>,
      'One print-ready chess diagram with custom styling',
      'PNG, JPEG, SVG'
    ]
  },
  {
    id: 'batch',
    cells: [
      <PageLink key="pagelink-4" href="/advanced-fen">
        Batch FEN Export
      </PageLink>,
      'Up to 10 positions with shared or individual styles',
      'ZIP of images, hand-off to LaTeX'
    ]
  }
];

export const overviewSection: DocSection = {
  intro: (
    <>
      ChessViewer turns chess positions into publication-quality diagrams. It
      covers orthodox chess, fairy chess compositions and LaTeX output for books
      and bulletins. You can edit, analyze and export a diagram without
      installing software or creating an account.
    </>
  ),
  topics: [
    {
      id: 'first-diagram',
      title: 'Your first diagram',
      body: (
        <>
          <Steps>
            <li>
              Open <PageLink href="/">Standard</PageLink>. Paste a position in{' '}
              <Term>FEN Notation</Term>, or choose a piece and place it on a
              square. If you only have a diagram image, recreate the position
              with the palette.
            </li>
            <li>
              Use <Term>Position Details</Term> to set the side to move and
              special move rights. Flip the view if needed, and use Board tools
              to mark squares or draw arrows while working.
            </li>
            <li>
              Choose <Term>Share</Term> for a position link, <Term>Copy</Term>{' '}
              for a quick PNG, or <Term>Download / Export</Term> for print size,
              board style and file formats.
            </li>
            <li>
              Press <Term>Save</Term> to star the position in History, or{' '}
              <Term>Add</Term> to include it in a batch. For a publication with
              credits and solutions, start a LaTeX project.
            </li>
          </Steps>
        </>
      )
    },
    {
      id: 'workspaces',
      title: 'Workspaces',
      body: (
        <>
          <DocTable
            head={['Page', 'What you build', 'What you get']}
            rows={WORKSPACES}
          />
        </>
      )
    },
    {
      id: 'choose-a-workflow',
      title: 'Choose the right output',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Study a move:</Term> open{' '}
              <PageLink href="/docs?tab=engines">Computer analysis</PageLink>{' '}
              and save the Stockfish move tree as PGN.
            </li>
            <li>
              <Term>Send a composition to a solver:</Term> use Save .inp to
              preserve its native Popeye rules and credits.
            </li>
            <li>
              <Term>Print a diagram or worksheet:</Term> use image export for
              files or LaTeX Studio for an editable document with captions.
            </li>
            <li>
              <Term>Move your work to another browser:</Term> export a History
              or Settings JSON backup and save each LaTeX project separately.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'how-your-work-is-stored',
      title: 'How your work is stored',
      body: (
        <>
          <p>
            Editor work, preferences and active projects are saved in this
            browser. History, cached analysis and the LaTeX project library use
            browser storage as well. A browser profile change, private session,
            quota error or browser data reset can make local work unavailable.
            Keep independent backups of work you need to retain.
          </p>
          <p>
            An <Term>optional account</Term> syncs history and supported
            preferences. Engine analysis and image generation run on this
            device. A database lookup sends an orthodox position to the selected
            service only when you request it. A shared URL gives its recipient
            access to the position it contains. See Accounts and sync for what
            transfers.
          </p>
        </>
      )
    },
    {
      id: 'supported-browsers',
      title: 'Supported browsers',
      body: (
        <>
          <p>
            ChessViewer is designed for recent desktop and mobile browsers.
            Features depend on the browser: folder selection, clipboard
            permissions and multi-threaded Stockfish may differ. See{' '}
            <PageLink href="/docs?tab=shortcuts">Keyboard and touch</PageLink>{' '}
            for alternatives to dragging.
          </p>
        </>
      )
    },
    {
      id: 'limits-to-know',
      title: 'Limits to know',
      body: (
        <>
          <p>
            You can place pieces freely in the editors. Stockfish and Popeye
            search within the time and memory you set, and a stopped or limited
            search is marked incomplete. A rotated symbol without a named walk
            has no move rules, so Popeye cannot solve with it.
          </p>
        </>
      )
    }
  ]
};
