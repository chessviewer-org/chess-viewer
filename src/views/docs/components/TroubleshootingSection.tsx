import {
  Bullets,
  Code,
  type DocSection,
  Kbd,
  PageLink,
  Term
} from './DocsParts';

export const troubleshootingSection: DocSection = {
  intro: (
    <>
      Find a fix by what you see on screen. Use the named controls to follow the
      steps.
    </>
  ),
  topics: [
    {
      id: 'board-does-not-update',
      title: 'The board does not update or a piece will not move',
      body: (
        <Bullets>
          <li>
            When the notation is invalid, the board can still show the last
            valid position. Check the error under the field and use the{' '}
            six-field reference .
          </li>
          <li>
            Check which colour is to move and whether{' '}
            <Term>Enforce chess rules</Term> is on. Turn it off beside the board
            or in Engine settings if Computer analysis is open. Press{' '}
            <Kbd>Escape</Kbd> to leave Erase, Highlight or Arrow mode before
            moving pieces.
          </li>
          <li>
            If a drag scrolls the page, tap a piece and then its destination, or
            focus the board and use its keyboard controls .{' '}
            <PageLink href="/settings?tab=appearance">
              Drag sensitivity
            </PageLink>{' '}
            changes how readily dragging starts.
          </li>
        </Bullets>
      )
    },
    {
      id: 'engine-does-not-start',
      title: 'The engine does not start or reports incomplete results',
      body: (
        <Bullets>
          <li>
            Check the panel’s power switch and allow the engine files to finish
            downloading on first use. Try again on a stable connection if
            loading fails.
          </li>
          <li>
            Stockfish expects an orthodox position suitable for analysis. Check
            the kings, pawns, whose turn it is and the move metadata. For a
            fairy composition open Fairy Chess Studio and apply the problem
            before starting Popeye.
          </li>
          <li>
            For an incomplete Popeye search, check its time and solution limits.
            A parser or solver error is different from a completed search with
            no solutions. Start with a simple stipulation, then add conditions
            and options one at a time to isolate an input problem.
          </li>
          <li>
            If the device struggles, start with a shorter time, fewer candidate
            lines or less memory. See{' '}
            <PageLink href="/docs?tab=engines">
              engine settings and output
            </PageLink>
            .
          </li>
        </Bullets>
      )
    },
    {
      id: 'popeye-import-problems',
      title: 'A Popeye file will not load or solve',
      body: (
        <Bullets>
          <li>
            Check that the file contains complete problem blocks and is at most
            1 MB. In a multi-problem file, choose another entry if the current
            composition uses pieces the editor cannot display.
          </li>
          <li>
            A previewable diagram can still contain unsupported solver
            instructions or invalid parameters. Use the full condition or option
            name to resolve ambiguous prefixes. In Popeye pieces, check{' '}
            <Code>S</Code> for knight and <Code>N</Code> for Nightrider.
          </li>
          <li>
            The <Term>Problem</Term> form does not change the board until you
            press <Term>Apply to board</Term>. For engine movement rules, choose
            a named walk instead of rotating a visual symbol.
          </li>
        </Bullets>
      )
    },
    {
      id: 'clipboard-and-downloads',
      title: 'Clipboard, downloads or folders are blocked',
      body: (
        <Bullets>
          <li>
            Paste text directly with <Kbd>Ctrl</Kbd>/<Kbd>Cmd</Kbd> +{' '}
            <Kbd>V</Kbd> if the clipboard button cannot read it. For a diagram,
            use PNG download if image copying is unavailable; for sharing,
            select and copy the link shown in the dialog.
          </li>
          <li>
            If the browser blocks multiple automatic downloads, choose{' '}
            <Term>Download ZIP</Term>. If folder access is unavailable, use ZIP
            and extract it where you want the files.
          </li>
          <li>
            If a printed board is the wrong size, disable the print dialog’s
            fit-to-page scaling and verify the width in the layout tool. For
            SVG, set the physical width in that tool.
          </li>
        </Bullets>
      )
    },
    {
      id: 'latex-compile-errors',
      title: 'LaTeX output skips a board or does not compile',
      body: (
        <Bullets>
          <li>
            Check the list of skipped diagrams for invalid notation. For fairy
            positions select <Term>Problem diagram</Term>; use an image export
            if the exact artwork of a named or custom symbol matters.
          </li>
          <li>
            Compile a <Term>Document</Term> directly. Insert a{' '}
            <Term>Snippet</Term> or <Term>Figure</Term> into an existing
            document and add the required packages to its preamble.
          </li>
          <li>
            When a package is missing, use the Install command shown in the
            Export tab. If boards do not fit their columns, reduce board size,
            reduce the column count, or increase the printable width.
          </li>
        </Bullets>
      )
    },
    {
      id: 'missing-work',
      title: 'Positions, projects or preferences are missing',
      body: (
        <Bullets>
          <li>
            Check the browser profile and site address you used. For signed-in
            history, check the account. In History clear filters and inspect{' '}
            <Term>Favorites</Term> and <Term>Archive</Term> before concluding a
            position is gone.
          </li>
          <li>
            Open <Term>Projects</Term> in LaTeX Studio to switch back to a saved
            project, or restore it from a project JSON file. Export projects
            separately before clearing browser data.
          </li>
          <li>
            For a history sync conflict, open the affected card’s{' '}
            <Term>Conflict</Term> badge. Keep both positions when both are
            useful. See backup and recovery options .
          </li>
        </Bullets>
      )
    }
  ]
};
