import styles from '@/pages/DocsPage/styles/docs.module.scss';

import {
  Bullets,
  Code,
  type DocSection,
  DocTable,
  Kbd,
  PageLink,
  Term
} from './DocsParts';

export const enginesSection: DocSection = {
  intro: (
    <>
      Open analysis with the computer icon beside the board. Engines run in your
      browser; positions are not sent to an analysis server. Use the switch in
      the panel to pause or resume a search. Results are saved on your device
      and survive a reload or a closed tab.
    </>
  ),
  topics: [
    {
      id: 'standard-chess-stockfish',
      title: 'Standard chess · Stockfish',
      body: (
        <>
          <Bullets>
            <li>
              Choose Stockfish 18 or 19 Lite in <Term>Engine settings</Term>.
              The score is shown from White&apos;s point of view. The search
              shows depth and its candidate lines as results arrive.
            </li>
            <li>
              Set search time, memory, threads and number of lines. Threads need
              a cross-origin isolated browser page; when unavailable, the
              single-threaded build is used.
            </li>
            <li>
              Hover over a move to preview its position. Select a move to play
              it on the board. The target icon asks Stockfish to examine the
              opponent&apos;s threat. Candidate lines can be expanded to see
              their later moves.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'fairy-chess-popeye',
      title: 'Fairy chess · Popeye',
      body: (
        <>
          <Bullets>
            <li>
              <PageLink href="/fairy-chess">Fairy Chess Studio</PageLink> uses
              Popeye 4.103 to solve the stipulation, conditions and options from
              its <Term>Problem</Term> tab. Its result is a solution count, not
              a Stockfish evaluation score.
            </li>
            <li>
              Set search time, memory, solution limit, threats and defensive
              variations. Expand a solution to inspect its moves; hover to
              preview a position on a small board, or select a move to show it
              on the main board.
            </li>
            <li>
              Named fairy walks and conditions use Popeye notation and rules.
              Merely rotating an unnamed symbol does not define its movement. A
              time-limited search may report only part of the solution set.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'settings-reference',
      title: 'Engine settings and defaults',
      body: (
        <>
          <DocTable
            head={['Control', 'Stockfish', 'Popeye']}
            rows={[
              {
                id: 'time',
                cells: [
                  'Search time',
                  '5, 10, 30, 60 or 120 seconds; default 10.',
                  'Same choices; default 30 seconds.'
                ]
              },
              {
                id: 'memory',
                cells: [
                  'Memory',
                  '16, 32, 64, 128 or 256 MB hash; default based on the device.',
                  '16, 32, 64 or 128 MB; default 32 MB.'
                ]
              },
              {
                id: 'lines',
                cells: [
                  'Results',
                  '1–3 candidate lines; default 3.',
                  '1–10 solutions; default 3. Threats and defensive variations are on by default.'
                ]
              },
              {
                id: 'threads',
                cells: [
                  'Threads',
                  'At most eight or the device’s available cores, with an isolated page; otherwise single-threaded.',
                  'No thread count control.'
                ]
              },
              {
                id: 'models',
                cells: [
                  'Model',
                  '18 Lite is the default; 19 Lite is also available.',
                  'Popeye 4.103.'
                ]
              }
            ]}
          />
          <p>
            Choose shorter runs or fewer lines when iterating on a position.
            Increase time for a more complete search; additional time does not
            make a limited result a proof of completeness.
          </p>
        </>
      )
    },
    {
      id: 'search-lifecycle',
      title: 'Pause, reopen and reuse analysis',
      body: (
        <>
          <Bullets>
            <li>
              On first use, the engine downloads before searching. The switch or
              closing the panel stops computation and keeps the latest results.
              Reopen it to resume an interrupted analysis with the previous
              result visible.
            </li>
            <li>
              Results belong to the position and settings that produced them.
              Changing either can trigger a new search. Returning to a completed
              request can reuse the result; a different position never borrows
              the previous position’s score.
            </li>
            <li>
              Up to 80 positions per engine are saved on this device. The move
              tree is saved separately per editor; it is distinct from FEN
              History. Clear cached evaluations under{' '}
              <PageLink href="/settings?tab=data">
                Settings → Data Management
              </PageLink>
              .
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'move-tree',
      title: 'Move tree, branches and annotations',
      body: (
        <>
          <Bullets>
            <li>
              Clicking an engine move adds only the continuation through the
              selected ply. Hover preview never changes the board. While the
              panel is open, use its first, previous, next and end controls to
              navigate the tree. Next follows the first child; End follows the
              main line.
            </li>
            <li>
              Right-click a tree move or use <Kbd>Shift</Kbd> + <Kbd>F10</Kbd>.
              Start an alternate line from the preceding position, promote a
              branch, or attach or clear <Code>!</Code>, <Code>?</Code>,{' '}
              <Code>!!</Code>, <Code>??</Code>, <Code>!?</Code> or{' '}
              <Code>?!</Code>.
            </li>
            <li>
              Delete the move with its descendants, remove the moves after it,
              or remove the moves before it. The last action makes that position
              the new root and keeps its continuations.{' '}
              <Term>Restore last edit</Term> reverses the last tree edit until
              you play or record another move.
            </li>
            <li>
              Free placements, removals and transformations are position edits
              and are shown separately from numbered moves. Only played engine
              continuations enter the tree; candidate lines can update without
              changing it.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'fairy-continuations',
      title: 'Popeye continuations and solver limits',
      body: (
        <>
          <p>
            For enforced fairy play, move choices come from Popeye’s recorded
            solution moves, including captures, rebirths and other multi-stage
            effects. When more than one recorded move has the same starting and
            ending square, choose the intended continuation in the move dialog.
            Leave enforcement off to build or change the diagram freely.
          </p>
          <p>
            Twins have separate labels. Time, maximum solutions, or an
            interrupted run can leave solutions undiscovered. A run also stops
            with an error after 4,096 recorded positions or 512 KB of solver
            output; narrow the stipulation or reduce the result limit and try
            again.
          </p>
        </>
      )
    },
    {
      id: 'variations-and-download',
      title: 'Variations and download',
      body: (
        <>
          <Bullets>
            <li>
              Right-click a move and choose <Term>New variation line</Term>. The
              board returns to the position before that move and an empty line
              appears in the history. Play a move to fill it, or cancel it with
              its close button.
            </li>
            <li>
              The download icon saves your analysis. Stockfish produces a PGN
              file that other chess programs can open, with variations,
              annotations and the engine&apos;s lines for the current position.
              Popeye produces a text file with the position, stipulation and
              saved solver output.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'engine-licenses-and-source',
      title: 'Engine licenses and source',
      body: (
        <>
          <p>
            The engines have their own licenses and source code. Read the{' '}
            <a href="/licenses/stockfish/NOTICE.txt" className={styles.link}>
              Stockfish notice
            </a>
            ,{' '}
            <a href="/licenses/popeye/NOTICE.txt" className={styles.link}>
              Popeye notice
            </a>{' '}
            and{' '}
            <a href="/licenses/README.md" className={styles.link}>
              third-party licenses
            </a>
            . Popeye’s terms require distribution in its entirety, so its
            complete source archive is served with its notice.
          </p>
        </>
      )
    }
  ]
};
