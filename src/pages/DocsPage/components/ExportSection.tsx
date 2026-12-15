import {
  Bullets,
  Code,
  type DocSection,
  DocTable,
  Steps,
  Term
} from './DocsParts';

export const exportSection: DocSection = {
  intro: (
    <>
      Press the download button above the board to open the export page. It has
      two tabs: Board Style and Export Settings.
    </>
  ),
  topics: [
    {
      id: 'board-style',
      title: 'Board Style',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Presets</Term> holds 20 colour themes, including a
              black-and-white Print theme. <Term>Custom</Term> gives you a live
              color picker. Choose the light or dark square to edit its hue,
              saturation and brightness. To save the pair, use the add tile on
              the last Presets page; name it (up to 10 characters) and choose
              Save. Custom preset tiles can be edited or deleted.
            </li>
            <li>
              <Term>Hatched dark squares</Term> draws dark squares as diagonal
              lines, the classic look of printed problem books.
            </li>
            <li>
              <Term>Piece set</Term> switches between 20 piece designs. The
              choice applies to the board, previews and every export.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'appearance-and-print',
      title: 'Coordinates, frames, and the size on paper',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Show Coordinates</Term> controls rank and file labels.{' '}
              <Term>Board Frame</Term> toggles the thin outline. The coordinate
              border and any printed problem details add to the total image
              dimensions; the centimeter size refers to the playable board.
            </li>
            <li>
              The single export preview inherits the orientation from the
              editor. To change it, flip the editor board before opening
              Download / Export. The position’s square names stay the same.
            </li>
            <li>
              For a Popeye problem, turn off{' '}
              <Term>Print the problem details below the diagram</Term> for a
              board-only image. The caption normally prints the composition
              details with its legend. SVG retains the source notation in its
              metadata.
            </li>
            <li>
              PNG and JPEG include print resolution metadata. SVG is vector
              artwork: set the physical width in the publishing tool if it
              imports the SVG at a different size.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'export-settings',
      title: 'Export Settings',
      body: (
        <>
          <Steps>
            <li>
              Tick one or more <Term>formats</Term>: PNG (lossless, best for
              print), JPEG (smaller files) or SVG (vector, scales to any size).
            </li>
            <li>
              Pick the <Term>quality</Term>: 1× is 300 DPI, 2× 600, 3× 900 and
              4× 1200 DPI. Higher quality increases raster pixel dimensions at
              the same board width. SVG artwork stays vector.
            </li>
            <li>
              Choose the printed <Term>board size</Term>: 4, 6 or 8 cm, or type
              any size between 4 and 8 cm.
            </li>
            <li>
              Optionally name the files. Separate names with commas to name each
              format, for example <Code>image1, vector1</Code>. Empty names
              become <Code>chessboard</Code>.
            </li>
            <li>
              Optionally turn on <Term>Folder Name</Term> to keep the files
              together. Chrome and Edge ask where to create the folder; other
              browsers download it as a ZIP archive. With several formats or a
              folder, <Term>Download ZIP</Term> packs the files into one
              archive.
            </li>
            <li>
              Press <Term>Download</Term>. If one format cannot be made, the
              others still download and a message explains what went wrong.
              Batch export has separate progress and pause controls.
            </li>
          </Steps>
        </>
      )
    },
    {
      id: 'formats-and-sizes',
      title: 'Formats and sizes',
      body: (
        <>
          <DocTable
            head={['Quality', 'DPI', '4 cm board', '6 cm board', '8 cm board']}
            rows={[
              {
                id: 'quality-1x',
                cells: ['1×', '300', '472 px', '709 px', '945 px']
              },
              {
                id: 'quality-2x',
                cells: ['2×', '600', '945 px', '1,417 px', '1,890 px']
              },
              {
                id: 'quality-3x',
                cells: ['3×', '900', '1,417 px', '2,126 px', '2,835 px']
              },
              {
                id: 'quality-4x',
                cells: ['4×', '1,200', '1,890 px', '2,835 px', '3,780 px']
              }
            ]}
          />
          <p>
            Sizes are for the board alone; coordinates add a narrow border. PNG
            and JPEG files carry their DPI, so word processors and print tools
            place them at the chosen physical size. SVG embeds the piece
            artwork, so the file opens anywhere without extra assets. Popeye
            compositions can print their credits and legend beneath the board.
          </p>
        </>
      )
    },
    {
      id: 'file-delivery',
      title: 'Individual files, folders and ZIP archives',
      body: (
        <>
          <p>
            The file-name hint states the order of selected formats. With
            multiple formats, provide one name per format in that order, or
            leave the names empty to use the default. Remove characters flagged
            by the file-name field and check the output list before downloading.
          </p>
          <p>
            <Term>Download</Term> saves individual files unless{' '}
            <Term>Folder Name</Term> is enabled. With folder delivery enabled,
            choose a parent folder when supported. Use <Term>Download ZIP</Term>{' '}
            to package the outputs into a single archive. If a browser blocks
            repeated downloads, ZIP is the simplest alternative.
          </p>
        </>
      )
    },
    {
      id: 'copy-instead-of-download',
      title: 'Copy instead of download',
      body: (
        <>
          <p>
            The <Term>Copy</Term> button above the board puts a PNG of the
            current diagram on the clipboard, ready to paste into a document,
            chat or slide.
          </p>
        </>
      )
    }
  ]
};
