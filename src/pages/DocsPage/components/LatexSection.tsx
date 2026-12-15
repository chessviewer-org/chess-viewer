import {
  Bullets,
  Code,
  type DocSection,
  DocTable,
  PageLink,
  Steps,
  Term
} from './DocsParts';
import { CAPTIONS, LAYOUTS, OUTPUTS } from './latexDocsData';

export const latexSection: DocSection = {
  intro: (
    <>
      <PageLink href="/latex">LaTeX Studio</PageLink> turns up to 100 positions
      into LaTeX for books, bulletins and problem collections. It writes the
      source in your browser; you compile it with pdfLaTeX or on Overleaf.
    </>
  ),
  topics: [
    {
      id: 'workflow',
      title: 'Workflow',
      body: (
        <>
          <Steps>
            <li>
              On <Term>Diagrams</Term>, add positions and their details.
            </li>
            <li>
              On <Term>Document</Term>, pick the layout, caption style, size and
              output type.
            </li>
            <li>
              On <Term>Export</Term>, check the preview, then download the{' '}
              <Code>.tex</Code> file or copy the code.
            </li>
            <li>Compile it with the commands shown on the Export tab.</li>
          </Steps>
        </>
      )
    },
    {
      id: 'diagrams-tab',
      title: 'Diagrams tab',
      body: (
        <>
          <Bullets>
            <li>
              The list on the left shows every diagram in print order, with
              search by author, stipulation or FEN.
            </li>
            <li>
              <Term>Add</Term> opens a dialog for positions from text or file.{' '}
              Inside it, <Term>From history</Term> adds saved positions.
            </li>
            <li>
              The editor on the right sets the FEN, the caption style for this
              diagram, the stipulation, award, author (
              <Code>Surname, First name</Code>, several separated by{' '}
              <Code>;</Code>) and source. <Term>Use for all diagrams</Term>{' '}
              copies them to every diagram.
            </li>
            <li>
              <Term>Notes and solution</Term> holds the caption, a remark and
              the solution, which is printed in the Solutions section.
            </li>
            <li>
              With the Annotated board layout,{' '}
              <Term>Highlights and arrows</Term> takes squares such as{' '}
              <Code>e4 d5</Code>, circled squares and arrows such as{' '}
              <Code>e2-e4 g1-f3</Code>.
            </li>
            <li>
              The arrows above the editor move to the previous or next diagram,
              reorder it, duplicate it or delete it.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'bulk-import-and-history',
      title: 'Add diagrams from text, file, history or batch',
      body: (
        <>
          <Bullets>
            <li>
              Open <Term>Add</Term> to paste one position or a list, open a
              position file, or add the starting position. The dialog shows how
              many positions it recognized and how many fit.
            </li>
            <li>
              For FEN and Fairy FEN, enter one line per position with optional
              pipe-separated credits, for example{' '}
              <Code>
                4k3/8/8/8/8/8/8/4K3 w - - 0 1 | Loyd, Sam | Example | #2
              </Code>
              .
            </li>
            <li>
              Paste complete Popeye blocks with line breaks; author, source and
              stipulation are read into the caption fields when available. The{' '}
              <Term>From history</Term> picker can add saved positions without
              retyping the notation.
            </li>
            <li>
              <Term>Open all in LaTeX Studio</Term> in Batch export sends valid
              diagrams into the project. A pristine starter project is replaced;
              otherwise the handoff appends new positions within the 100-diagram
              limit.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'captions-and-metadata',
      title: 'Problem credits, game captions, and solutions',
      body: (
        <>
          <p>
            Use problem metadata for stipulation, award, composer and source.
            The expanded fields include dedication, after, version, conditions
            and twins. Game-style captions have White, Black, event and date
            fields. Use <Term>Notes and solution</Term> for a caption, remark
            and solution text; turn on <Term>Solutions section</Term> to print
            solutions at the end.
          </p>
          <p>
            Each diagram can keep the document caption style or override it
            independently. Use <Term>Use for all diagrams</Term> only after
            checking the source diagram’s credits. Reorder diagrams with Move
            earlier/later; the list order is the print order.
          </p>
        </>
      )
    },
    {
      id: 'diagram-marks',
      title: 'Per-diagram orientation, highlights, circles and arrows',
      body: (
        <>
          <p>
            Flip a diagram without rewriting the FEN where supported. The
            Problem diagram layout always prints White at the bottom, without
            coordinates, and prints the piece count beside the stipulation. On
            the <Term>Annotated board</Term> layout, use squares such as{' '}
            <Code>e4 d5</Code> for highlights, <Code>f7</Code> for a circle, or
            pairs such as <Code>e2-e4 g1-f3</Code> for arrows. Give each type
            its own color. Correct any square or arrow that the editor flags
            before exporting.
          </p>
          <p>
            Document boards use the standard black-and-white Print style. The
            preview shows package glyphs on a paper sheet; run the generated
            source in LaTeX and check the final PDF before publishing.
          </p>
        </>
      )
    },
    {
      id: 'layouts',
      title: 'Layouts',
      body: (
        <>
          <DocTable head={['Layout', 'Package', 'Best for']} rows={LAYOUTS} />
        </>
      )
    },
    {
      id: 'caption-styles',
      title: 'Caption styles',
      body: (
        <>
          <DocTable head={['Style', 'Text around the board']} rows={CAPTIONS} />
          <p>
            The Document tab sets the default style; each diagram can override
            it.
          </p>
        </>
      )
    },
    {
      id: 'document-tab',
      title: 'Document tab',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Board size</Term>: Tiny, Small, Normal or Large.{' '}
              <Term>Diagrams per row</Term>: 1 to 4, subject to the layout. A
              layout check warns when a board is wider than its column and
              suggests a column count that fits.
            </li>
            <li>
              <Term>Number the diagrams</Term> prints No. 1, No. 2 and so on;{' '}
              <Term>Solutions section</Term> lists every solution at the end.
              Classic and Annotated board layouts can show coordinates and piece
              count. Annotated board also offers the side-to-move marker.
            </li>
            <li>
              For a full document: title, document author, paper (A4, A5,
              Letter), font size (10, 11, 12 pt), class (article, report, book)
              and margins from 5 to 50 mm.
            </li>
          </Bullets>
          <DocTable head={['Output', 'What you get']} rows={OUTPUTS} />
        </>
      )
    },
    {
      id: 'export-tab',
      title: 'Export tab',
      body: (
        <>
          <Bullets>
            <li>
              The counters show the number of diagrams, lines and kilobytes.
            </li>
            <li>
              Set the <Term>file name</Term>, then <Term>Download</Term> the{' '}
              <Code>.tex</Code> file or <Term>Copy</Term> the code.
            </li>
            <li>
              <Term>Preview</Term> draws the diagrams on a paper sheet;{' '}
              <Term>Code</Term> shows the syntax-coloured source.
            </li>
            <li>
              <Term>Install</Term> and <Term>Compile</Term> show the exact{' '}
              <Code>tlmgr install</Code> and <Code>pdflatex</Code> commands for
              your layout and output.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'compile-the-document',
      title: 'Compile the document',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Without installing anything</Term>: create a project on
              Overleaf, paste the Document output and compile. Use the required
              package for the selected layout.
            </li>
            <li>
              <Term>TeX Live or TinyTeX</Term>: run the install command from the
              Export tab, then <Code>pdflatex chess-diagrams.tex</Code>.
            </li>
            <li>
              <Term>MiKTeX</Term> (Windows) installs missing packages on first
              use. <Term>MacTeX</Term> (macOS) already contains them.
            </li>
            <li>
              Check package paths with{' '}
              <Code>kpsewhich skak.sty chessboard.sty diagram.sty</Code>; every
              file must print a path.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'projects',
      title: 'Projects',
      body: (
        <>
          <Bullets>
            <li>
              The project is saved in your browser automatically and is still
              there on your next visit.
            </li>
            <li>
              <Term>Save</Term> downloads it as a <Code>.json</Code> file and{' '}
              <Term>Open</Term> loads one back. <Term>New</Term> starts an empty
              project.
            </li>
            <li>
              <Term>Undo</Term> reverses deleting a diagram, starting a new
              project or opening a file.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'project-library',
      title: 'Saved projects, library, and project JSON',
      body: (
        <>
          <p>
            <Term>Projects</Term> lists saved projects on this device. Switch
            projects there, or use Delete and Restore inside the library.{' '}
            <Term>New</Term> starts a separate project.{' '}
            <Term>Save project</Term> exports editable JSON;{' '}
            <Term>Open project</Term> imports a project JSON as a separate
            project. A <Code>.tex</Code> export is publishing output and cannot
            replace a project backup.
          </p>
          <p>
            Keep a project JSON for each publication you need to move or
            recover. The library is local to the browser; signing in does not
            put those saved projects on another device.
          </p>
        </>
      )
    },
    {
      id: 'safe-output',
      title: 'Safe output',
      body: (
        <>
          <p>
            Text fields are escaped for LaTeX, so you can type <Code>#2</Code>,{' '}
            <Code>50%</Code> or <Code>R&amp;D</Code> as they are. Invalid
            positions are listed as skipped; fix their notation before exporting
            the final document. Detail fields hold up to 500 characters and
            solutions up to 2,000.
          </p>
        </>
      )
    }
  ]
};
