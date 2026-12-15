import {
  Bullets,
  Code,
  type DocSection,
  PageLink,
  Steps,
  Term
} from './DocsParts';

export const batchSection: DocSection = {
  intro: (
    <>
      The <PageLink href="/advanced-fen">Advanced</PageLink> page exports up to
      10 positions in one job, with shared or individual settings. Download just
      the active diagram or package the entire set as a ZIP for a worksheet,
      article or course.
    </>
  ),
  topics: [
    {
      id: 'add-positions',
      title: 'Add positions',
      body: (
        <>
          <Bullets>
            <li>
              Open the page with <Term>Advanced</Term> above the FEN box, or
              press <Term>Add</Term> in the FEN toolbar to send the current
              position to the batch.
            </li>
            <li>
              On <Term>Positions</Term>, paste one FEN, Fairy FEN or Popeye
              problem per card. A new empty card appears when every card is
              filled, up to 10. A green dot marks a valid position; the
              clipboard icon pastes into a card and the star saves it to
              favourites.
            </li>
            <li>
              Each card names its format and a Popeye card summarises the
              stipulation, conditions, pieces and twins. A Popeye problem takes
              the full width and keeps its line breaks.
            </li>
            <li>
              <Term>Import</Term> reads a <Code>.inp</Code>, <Code>.txt</Code>{' '}
              or <Code>.fen</Code> file. <Term>Clear all</Term> asks you to
              press once more before it empties the batch.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'import-and-validation',
      title: 'Bulk import, duplicate checks and invalid positions',
      body: (
        <>
          <Bullets>
            <li>
              Import a file up to 1 MB: use one FEN or Fairy FEN per line, or
              complete Popeye problem blocks. The batch adds new valid positions
              until its 10-position limit. It reports skipped imports.
            </li>
            <li>
              Invalid cards can remain in the position list so you can repair
              their input, but preview and export use only valid positions. The
              LaTeX handoff also uses the valid set.
            </li>
            <li>
              Removing a card removes it from this batch. A position that is
              already starred can still be managed independently in History.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'preview-and-export',
      title: 'Preview and export',
      body: (
        <>
          <Steps>
            <li>
              Open <Term>Preview / Export</Term> →{' '}
              <Term>Board Style &amp; Preview</Term>. The player steps through
              every position, automatically or with the arrows, so you can check
              the batch before downloading.
            </li>
            <li>
              Pick the colour preset, hatched dark squares and piece set for the
              position on screen. Each position can have its own style;{' '}
              <Term>Apply to All Positions</Term> copies the current colours,
              pieces, coordinates, frame, orientation and export settings to
              every position.
            </li>
            <li>
              On <Term>Export Settings</Term>, choose formats, quality and board
              size exactly as on the single export page, then download the ZIP.
              If a file cannot be made, the ZIP still holds every other file and
              a message names the one that is missing.
            </li>
          </Steps>
        </>
      )
    },
    {
      id: 'playback-and-styling',
      title: 'Playback, per-position settings and shared style',
      body: (
        <>
          <p>
            Use Previous or Next to inspect a position without waiting, or Play
            to cycle automatically. Change the seconds in the playback bar to
            adjust the interval. The preview board can be edited; this updates
            the selected position in the batch.
          </p>
          <p>
            With <Term>Apply to all positions</Term> off, changes apply to the
            position you are viewing. Turn it on to use the current settings
            across the batch, then recheck any individually styled diagrams. The
            active diagram is identified by its position counter.
          </p>
        </>
      )
    },
    {
      id: 'smart-file-naming',
      title: 'Smart naming and active versus ZIP download',
      body: (
        <>
          <Bullets>
            <li>
              Enter <Code>Tactic</Code> to produce <Code>Tactic-1</Code>,{' '}
              <Code>Tactic-2</Code>, and so on in batch order.
            </li>
            <li>
              Enter <Code>Sicilian[1-4], Trap[5-6]</Code> to number the first
              group from <Code>Sicilian-1</Code> through <Code>Sicilian-4</Code>{' '}
              and the second from <Code>Trap-1</Code>. The form previews the
              name for the active diagram.
            </li>
            <li>
              <Term>Download Active</Term> exports only the position in the
              preview, in the selected formats. <Term>Download ZIP</Term>{' '}
              packages all valid positions. With several formats selected, each
              position can produce several files.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'send-the-batch-to-latex',
      title: 'Send the batch to LaTeX',
      body: (
        <>
          <p>
            Under the preview, <Term>Open all in LaTeX Studio</Term> hands every
            valid position to the LaTeX Studio. A project that still holds only
            the untouched starting position is replaced; otherwise the positions
            are appended and duplicates are skipped.
          </p>
        </>
      )
    }
  ]
};
