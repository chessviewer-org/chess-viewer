import styles from '@/pages/DocsPage/styles/docs.module.scss';

import {
  Bullets,
  Code,
  type DocSection,
  DocTable,
  PageLink,
  Steps,
  Term
} from './DocsParts';
import { NOTATION, POPEYE_EXAMPLE } from './fairyDocsData';

export const fairyChessSection: DocSection = {
  intro: (
    <>
      <PageLink href="/fairy-chess">Fairy Chess Studio</PageLink> builds
      composition diagrams with neutral and rotated pieces, 162 named walks from
      the Popeye catalogue, stipulations, conditions and options, and solves
      them with Popeye 4.103. Its <Term>Diagram</Term> tab shares the board,
      toolbar and export of the standard editor; the <Term>Problem</Term> tab
      holds the stipulation, conditions, options and credits.
    </>
  ),
  topics: [
    {
      id: 'symbols-tab',
      title: 'Symbols tab',
      body: (
        <>
          <Bullets>
            <li>
              The first page holds <Term>White and Black</Term> rows; the second
              holds <Term>Neutral</Term> pieces and <Term>Markers</Term>. Use
              the dots below, arrow keys in the panel, or swipe left/right on a
              phone. Each colour row holds six orthodox shapes. A neutral piece
              belongs to both sides and is drawn half white, half black.
            </li>
            <li>
              The <Term>rotation switch</Term> (0°, 90°, 180°, 270°) turns every
              symbol in the palette. By convention an upside-down queen is a
              Grasshopper and an upside-down knight a Nightrider; other meanings
              belong in the stipulation or legend.
            </li>
            <li>
              <Term>Markers</Term> label squares with a circle, cross, square,
              triangle, asterisk or dame. Choose white, black or neutral beside
              the symbol page controls.
            </li>
            <li>
              Drag a symbol onto the board, or click it and then click a square.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'named-pieces-tab',
      title: 'Named pieces tab',
      body: (
        <>
          <Bullets>
            <li>
              The catalogue holds the 162 walks of the English Popeye manual,
              including the six orthodox ones, shown as letter discs and paged
              in two rows. Use the dots, the arrows or a swipe to move between
              pages.
            </li>
            <li>
              The <Term>White / Black / Neutral</Term> switch sets the colour of
              the pieces you place.
            </li>
            <li>
              The family filter narrows the catalogue to leapers, riders,
              hoppers and other groups. The groups are ChessViewer&apos;s own,
              for browsing.
            </li>
            <li>
              <Term>Search</Term> matches a walk&apos;s name or Popeye code,
              such as <Code>G</Code> for Grasshopper or <Code>N</Code> for
              Nightrider.
            </li>
            <li>
              <Term>Attributes</Term> toggles any of 20 Popeye attributes, such
              as Royal, Chameleon, Kamikaze or Paralysing. Pieces placed while
              an attribute is on carry it.
            </li>
            <li>
              Walks with a conventional diagram glyph are drawn with it; the
              rest appear as their letter code and are explained in the printed
              legend. Two walks that share a glyph stay distinct in history,
              undo and export.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'fairy-fen',
      title: 'Fairy FEN',
      body: (
        <>
          <p>
            The FEN box accepts Fairy FEN as defined by Joost de Heer: a{' '}
            <Code>-</Code> prefix marks a neutral piece and <Code>*1</Code>,{' '}
            <Code>*2</Code>, <Code>*3</Code> turn a piece 90°, 180° or 270°
            clockwise. Ordinary FEN letters keep their meaning, so{' '}
            <Code>N</Code> is always a knight.
          </p>
          <DocTable head={['Piece', 'Fairy FEN']} rows={NOTATION} />
          <p>
            A placement-only FEN is enough for a diagram. Named walks,
            attributes and conditions are not part of Fairy FEN; they are kept
            in the Popeye problem. The board is 8 × 8.
          </p>
        </>
      )
    },
    {
      id: 'problem-tab',
      title: 'Problem tab',
      body: (
        <>
          <Steps>
            <li>
              <Term>Stipulation</Term>: type it, pick a quick chip such as{' '}
              <Code>#2</Code>, <Code>h#2</Code>, <Code>s#2</Code>,{' '}
              <Code>r#2</Code>, <Code>ser-h#5</Code> or <Code>h=2</Code>, or
              switch to <Term>Structured</Term> to enter a Popeye SStipulation
              expression.
            </li>
            <li>
              <Term>Conditions</Term>: one or more per line with their
              parameters, for example <Code>Circe RexInclusive Mirror</Code> or{' '}
              <Code>Imitator d4</Code>. Abbreviations follow Popeye&apos;s own
              rules. Each condition is a chip you can edit or remove;{' '}
              <Term>Add a condition</Term> searches all 242 Popeye conditions
              with their parameter syntax.
            </li>
            <li>
              <Term>Options</Term>: solving options such as <Code>SetPlay</Code>
              , <Code>Try</Code> or <Code>WhiteToPlay</Code>, searchable across
              all 38 options.
            </li>
            <li>
              <Term>Details</Term> (optional): author, source, title, remarks
              and twin declarations.
            </li>
            <li>
              Press <Term>Apply to board</Term>. The legend under the board then
              shows the stipulation, conditions and the named pieces in use.
            </li>
          </Steps>
        </>
      )
    },
    {
      id: 'stipulations-and-parameters',
      title: 'Stipulations, parameters and twins',
      body: (
        <>
          <Bullets>
            <li>
              <Code>#2</Code> asks for mate in two; <Code>h#2</Code> is a
              helpmate in two; <Code>s#2</Code> is a selfmate in two. Switch to{' '}
              <Term>Structured</Term> to enter <Code>SStipulation</Code>. The
              goal picker includes examples of 23 Popeye goal types, such as
              capture, circuit, proof game and A-to-B.
            </li>
            <li>
              In condition and option lists, a case-insensitive prefix works
              only when it uniquely identifies a name; an exact name wins.{' '}
              <Code>madr</Code> identifies Madrasi; <Code>Circ</Code> is
              ambiguous. Use <Term>Edit as text</Term> when pasting several
              entries or detailed parameters. Popeye checks parameter syntax and
              compatibility when solving.
            </li>
            <li>
              Add author, title, source and remarks under <Term>Details</Term>.
              Enter one twin per line or start from a template. The twin picker
              includes 13 twinnings plus <Code>ZeroPosition</Code>. Applying the
              problem updates the legend; expand it to see the fairy pieces or
              twins when available.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'popeye-files',
      title: 'Popeye files',
      body: (
        <>
          <p>
            <Term>Import</Term> and <Term>Save .inp</Term> sit in the studio
            header. Import reads <Code>.inp</Code>, <Code>.txt</Code> and{' '}
            <Code>.fen</Code> files; Save downloads the applied problem as a
            Popeye input file:
          </p>
          <pre className={styles.codeBlock}>{POPEYE_EXAMPLE}</pre>
          <Bullets>
            <li>
              Pieces, Forsyth placement, stipulation, conditions, options,
              authorship, remarks and twins are preserved. In Popeye notation{' '}
              <Code>S</Code> is the knight and <Code>N</Code> the Nightrider.
            </li>
            <li>
              One 8 × 8 problem in English, German or French opens on the board.
              German and French problems keep their language: editing and{' '}
              <Term>Save .inp</Term> write them back in German or French, while
              Popeye solves the English translation made with its own tables.
            </li>
            <li>
              A file with several problems opens as a collection: a bar above
              the tabs lists every problem with its author and stipulation and
              has previous and next buttons. A problem with total invisible
              pieces stays in the list as <Term>Cannot be shown</Term>.
            </li>
            <li>
              Twins are solved by Popeye; the first solution of each twin shows
              its label, such as <Code>b) wQd1--&gt;c1</Code>.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'composition-round-trip',
      title: 'From composition to file and back',
      body: (
        <>
          <Steps>
            <li>
              Import a position or place the named walks and attributes needed
              for the intended rules. Palette changes apply to pieces you place
              after the change; pieces already on the board keep their identity.
            </li>
            <li>
              Fill out the Problem tab, then <Term>Apply to board</Term>. Open
              analysis to solve the applied problem and inspect its move
              variations.
            </li>
            <li>
              Use <Term>Save .inp</Term> to keep a portable input file. Import
              works up to 1 MB. For a collection, switch problems using the
              chooser or previous/next arrows; use Save to export the problem on
              the board.
            </li>
            <li>
              Use an image for appearance and an <Code>.inp</Code> file for the
              original rules. When publishing, check the printed piece count,
              conditions, credits and legend separately from the solver’s
              result.
            </li>
          </Steps>
        </>
      )
    },
    {
      id: 'export-sharing-and-latex',
      title: 'Export, sharing and LaTeX',
      body: (
        <>
          <Bullets>
            <li>
              PNG, JPEG and SVG exports include the legend, conditions and
              credits. SVG also embeds the source notation. You can turn the
              printed problem details off in Export Settings.
            </li>
            <li>
              Share links keep the position in the part of the address after{' '}
              <Code>#</Code>, which browsers never send to a server.
            </li>
            <li>
              In <PageLink href="/latex">LaTeX Studio</PageLink> fairy positions
              use the <Code>diagram</Code> package, which supports neutral and
              rotated pieces. LaTeX uses its own glyph mapping and may omit or
              approximate symbols it cannot represent; use an image when the
              exact diagram artwork matters.
            </li>
            <li>
              Database search is disabled for fairy positions, because Lichess
              and ChessDB only understand orthodox FEN.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'limits',
      title: 'Limits',
      body: (
        <>
          <p>
            You can place pieces freely in the editor. Conditions take effect
            when Popeye solves the problem. Use a named walk when its exact
            moves matter. The 8 × 8 board supports quarter-turn symbols;
            arbitrary angles, free text labels and other board sizes are outside
            this editor.
          </p>
        </>
      )
    }
  ]
};
