import {
  EN_PASSANT_POSITION,
  FAIRY_POSITION,
  POPEYE_INPUT,
  START_POSITION
} from './examples';

export const handbook = {
  page: {
    title: 'ChessViewer handbook',
    content: 'Documentation',
    chapters: 'Documentation chapters',
    sequence: 'Page sequence',
    previous: 'Previous chapter',
    next: 'Next chapter',
    readGuide: 'Read the editor guide',
    openEditor: 'Open the editor',
    groups: {
      start: 'Start here',
      compose: 'Compose & publish',
      manage: 'Manage your work',
      reference: 'Reference'
    },
    search: {
      region: 'Search the handbook',
      field: 'Search documentation',
      hint: 'Search the handbook…',
      clear: 'Clear search',
      none: 'No matches. Try a feature name such as “castling”, “twins” or “DPI”.',
      matches: 'Matching topics: {count}'
    }
  },
  overview: {
    title: 'Overview',
    intro:
      'ChessViewer turns chess positions into publication-quality diagrams. It covers orthodox chess, fairy chess compositions and LaTeX output for books and bulletins. You can edit, analyze and export a diagram without installing software or creating an account.',
    topics: {
      'first-diagram': {
        title: 'Your first diagram',
        body: [
          {
            steps: [
              'Open [Standard](/). Paste a position in **FEN Notation**, or choose a piece and place it on a square. If you only have a diagram image, recreate the position with the palette.',
              'Use **Position Details** to set the side to move and special move rights. Flip the view if needed, and use Board tools to mark squares or draw arrows while working.',
              'Choose **Share** for a position link, **Copy** for a quick PNG, or **Download / Export** for print size, board style and file formats.',
              'Press **Save** to star the position in History, or **Add** to include it in a batch. For a publication with credits and solutions, start a LaTeX project.'
            ]
          }
        ]
      },
      workspaces: {
        title: 'Workspaces',
        body: [
          {
            head: ['Page', 'What you build', 'What you get'],
            rows: [
              [
                '[Standard](/)',
                'Orthodox positions from FEN or by hand',
                'PNG, JPEG, SVG, share link'
              ],
              [
                '[Fairy Chess Studio](/fairy-chess)',
                'Neutral and rotated symbols, 162 named walks, all Popeye conditions and options, Popeye solving',
                'PNG, JPEG, SVG with legend, Popeye .inp, Olive .olv'
              ],
              [
                '[LaTeX](/latex)',
                'Up to 100 diagrams with credits, stipulations and solutions',
                '.tex for skak, chessboard or diagram'
              ],
              [
                '[Export Chess Diagram](/export)',
                'One print-ready chess diagram with custom styling',
                'PNG, JPEG, SVG'
              ],
              [
                '[Batch FEN Export](/advanced-fen)',
                'Up to 10 positions with shared or individual styles',
                'ZIP of images, hand-off to LaTeX'
              ]
            ]
          }
        ]
      },
      'choose-a-workflow': {
        title: 'Choose the right output',
        body: [
          {
            bullets: [
              '**Study a move:** open [Computer analysis](/docs/engines) and save the Stockfish move tree as PGN.',
              '**Send a composition to a solver:** use **Save** and choose Popeye `.inp` or Olive `.olv` to preserve its rules and credits.',
              '**Print a diagram or worksheet:** use image export for files or LaTeX Studio for an editable document with captions.',
              '**Move your work to another browser:** export a History or Settings JSON backup and save each LaTeX project separately.'
            ]
          }
        ]
      },
      'how-your-work-is-stored': {
        title: 'How your work is stored',
        body: [
          'Editor work, preferences and active projects are saved in this browser. History, cached analysis and the LaTeX project library use browser storage as well. A browser profile change, private session, quota error or browser data reset can make local work unavailable. Keep independent backups of work you need to retain.',
          'An **optional account** syncs history and supported preferences. Engine analysis and image generation run on this device. A database lookup sends an orthodox position to the selected service only when you request it. A shared URL gives its recipient access to the position it contains. See [Accounts and sync](/docs/settings) for what transfers.'
        ]
      },
      'supported-browsers': {
        title: 'Supported browsers',
        body: [
          'ChessViewer is designed for recent desktop and mobile browsers. Features depend on the browser: folder selection, clipboard permissions and multi-threaded Stockfish may differ. See [Keyboard and touch](/docs/shortcuts) for alternatives to dragging.'
        ]
      },
      'limits-to-know': {
        title: 'Limits to know',
        body: [
          'You can place pieces freely in the editors. Stockfish and Popeye search within the time and memory you set, and a stopped or limited search is marked incomplete. A rotated symbol without a named walk has no move rules, so Popeye cannot solve with it.'
        ]
      }
    }
  },
  editor: {
    title: 'Standard editor',
    intro:
      'The [Standard](/) page turns any chess position into a diagram. Set up the position, choose how the board looks, then copy, share or export it.',
    topics: {
      'set-up-a-position': {
        title: 'Set up a position',
        body: [
          {
            steps: [
              '**Paste a FEN** into the FEN Notation box. The board updates as soon as the FEN is valid; an error explains what is wrong otherwise.',
              '**Drag pieces** from the White and Black palettes onto the board, or click a palette piece and then click a square. Use **Erase** in Board tools to remove pieces.',
              '**Use the keyboard**: focus the board, move with the arrow keys, press [[Enter]] or [[Space]] to pick up and place a piece, and [[Delete]] to remove it.'
            ]
          }
        ]
      },
      'fen-toolbar': {
        title: 'FEN toolbar',
        body: [
          {
            bullets: [
              '**Paste** reads a FEN from your clipboard.',
              '**Add** puts the position into the batch on the [Advanced](/advanced-fen) page and turns green. Press it again to take the position back out.',
              '**Save** stores the position in your favourites.',
              '**Reset** loads the starting position and **Clear** empties the board.'
            ]
          }
        ]
      },
      'board-actions': {
        title: 'Board actions',
        body: [
          {
            bullets: [
              '**Undo** and **Redo** step through your changes: [[Ctrl]] + [[Z]] and [[Ctrl]] + [[Y]].',
              '**Flip** turns the board so Black is at the bottom: [[F]].',
              '**Position Details** sets the side to move, castling rights and en passant target. Undo restores the previous settings.',
              '**Copy** puts a PNG of the board on your clipboard.',
              '**Share** shows the link and underlying notation. The recipient loads the position in the matching editor; their board style, drawings, history and engine state are separate.',
              '**Download** opens the export page with every format and size option.',
              'Coordinates and a frame are always shown in the editor. Use **Show Coordinates** and **Board Frame** on the export page to change the exported diagram.'
            ]
          }
        ]
      },
      'board-annotations': {
        title: 'Highlights, arrows and the piece counter',
        body: [
          {
            bullets: [
              '**Erase** removes a piece when you activate its square. **Highlight** toggles a square. In **Arrow** mode, drag from start to finish or activate the two squares in order. Activate the same squares again to remove the arrow. You can also right-drag to draw an arrow without switching tools.',
              '**Clear marks** removes all highlights and arrows. The position string, the share link and **Copy image** do not carry these marks. The Export page does: keep **Arrows and Highlights** ticked to print them in PNG, JPEG and SVG. For LaTeX, use the Annotated board layout in LaTeX Studio.',
              'The Board tools counter lists White + Black, then Neutral when present. It is useful when checking a diagram against a problem’s printed piece count.'
            ]
          }
        ]
      },
      'position-actions': {
        title: 'Mirror, rotate, shift and reverse colors',
        body: [
          {
            head: ['Tool', 'Effect on the position'],
            rows: [
              [
                'Mirror',
                'Reflect left–right, up–down, or across either diagonal (a8–h1 or a1–h8).'
              ],
              [
                'Rotate',
                'Move pieces around the board by 90° left, 180°, or 90° right.'
              ],
              [
                'Shift',
                'Move the position one square in any of eight directions from White’s perspective. A direction is disabled if a piece or marker would leave the board.'
              ],
              [
                'Colours → Swap in place',
                'Exchange White and Black on their current squares; neutral pieces retain their color.'
              ],
              [
                'Colours → Reverse colours',
                'Reflect the ranks and swap colors, so a white piece on a1 becomes black on a8. The side to move changes.'
              ],
              [
                'Flip',
                'Change which side you see at the bottom. The position and square names stay the same.'
              ]
            ]
          },
          'Position transforms are undoable edits. They clear castling and en passant rights; check **Position Details** before analyzing the transformed board. If the composition has condition parameters or twins that refer to squares, review the text after any transform.'
        ]
      },
      'free-editing-and-legal-moves': {
        title: 'Free editing and enforced moves',
        body: [
          'By default the board is for setting up diagrams, including intermediate positions that would not be legal during play. Legal orthodox moves played in turn are recorded as moves. Out-of-turn or illegal edits in free mode change the diagram without spending a turn.',
          '**Enforce chess rules** limits Standard to legal moves and shows available destinations for the selected piece. The same option appears beside the board in the editor and in **Engine settings** while Computer analysis is open. Turn it off for free editing. See [fairy continuations](/docs/engines) for how enforcement behaves in Popeye.'
        ]
      },
      'keyboard-editing': {
        title: 'Keyboard editing',
        body: [
          {
            bullets: [
              '[[1]]–[[6]]: King, Queen, Rook, Bishop, Knight, Pawn. The selected colour is retained.',
              'Fairy: [[7]] circle, [[8]] cross, [[9]] square, [[0]] triangle.',
              '[[C]] cycles White/Black (and Neutral in Fairy). [[Shift]] + [[C]] cycles backwards.',
              'Fairy symbols: [[R]] rotates clockwise; [[Shift]] + [[R]] rotates backwards. Named walks retain their identity when changing colour.',
              'Selection focuses the board. Use arrow keys and [[Enter]] to place, [[Delete]] to remove, [[Escape]] to cancel. Shortcuts leave text fields and open menus alone.'
            ]
          }
        ]
      },
      'open-a-position-from-a-link': {
        title: 'Open a position from a link',
        body: [
          'Add a URL-encoded FEN after `#position=` and the editor opens it directly, for example `chessvision.org/#position=…`. Share and History use this form. Browsers omit the fragment from the HTTP request. Anyone you give the full URL to can read the encoded position.'
        ]
      },
      'embed-a-board': {
        title: 'Embed a board on a website',
        body: [
          'In [Standard](/) or [Fairy Chess Studio](/fairy-chess), open **Share** and choose 320, 480 or 640 px under **Embed on a website**. **Copy code** gives you an `<iframe>` to paste into the HTML of a blog or lesson page.',
          'The board keeps the position, orientation, square colors and piece set you had when you copied the code. To change it later, copy a new code. Readers cannot move the pieces; a click opens the position in the editor.',
          'The address can also be written by hand: `chessvision.org/embed?fen=…`, or `?popeye=…` for a Popeye problem. Optional parts are `orientation` (`white` or `black`), `light` and `dark` (six hexadecimal digits without `#`) and `pieces` (a piece set such as `cburnett`). A wrong value shows a message instead of the board. A problem’s stipulation and conditions are not shown on the board; they open with it in the editor.',
          'The embedded page does not read the reader’s account, history or settings.'
        ]
      },
      'database-search': {
        title: 'Database search',
        body: [
          'Under the board, **Search** looks the position up on Lichess or ChessDB. A result can open in a new tab. **Open** for PDB and YACPDB launches the provider for a manual search; sign in there if required. Automatic lookups send the FEN only on request and may ask for a Cloudflare Turnstile check. A fairy position cannot be submitted through this panel.'
        ]
      }
    }
  },
  engines: {
    title: 'Computer analysis',
    intro:
      'Open analysis with the computer icon beside the board. Engines run in your browser; positions are not sent to an analysis server. Use the switch in the panel to pause or resume a search. Results are saved on your device and survive a reload or a closed tab.',
    topics: {
      'standard-chess-stockfish': {
        title: 'Standard chess · Stockfish',
        body: [
          {
            bullets: [
              "Choose Stockfish 18 or 19 Lite in **Engine settings**. The score is shown from White's point of view. The search shows depth and its candidate lines as results arrive.",
              'Set search time, memory, threads and number of lines. Threads need a cross-origin isolated browser page; when unavailable, the single-threaded build is used.',
              "Hover over a move to preview its position. Select a move to play it on the board. The target icon asks Stockfish to examine the opponent's threat. Candidate lines can be expanded to see their later moves."
            ]
          }
        ]
      },
      'fairy-chess-popeye': {
        title: 'Fairy chess · Popeye',
        body: [
          {
            bullets: [
              '[Fairy Chess Studio](/fairy-chess) uses Popeye 4.103 to solve the stipulation, conditions and options from its **Problem** tab. Its result is a solution count, not a Stockfish evaluation score.',
              'Set search time, memory, visible solutions (1–5), threats and defensive variations. Page through the rest with the arrows under the list. Expand a solution to inspect its moves; hover to preview a position on a small board, or select a move to show it on the main board.',
              'Named fairy walks and conditions use Popeye notation and rules. Merely rotating an unnamed symbol does not define its movement. A time-limited search may report only part of the solution set.'
            ]
          }
        ]
      },
      'settings-reference': {
        title: 'Engine settings and defaults',
        body: [
          {
            head: ['Control', 'Stockfish', 'Popeye'],
            rows: [
              [
                'Search time',
                'From 5 seconds to 10 minutes; default 10 seconds.',
                'Same choices; default 30 seconds.'
              ],
              [
                'Memory',
                '16, 32, 64, 128 or 256 MB hash; default based on the device.',
                '16, 32, 64 or 128 MB; default 32 MB.'
              ],
              [
                'Results',
                '1–3 candidate lines; default 3.',
                'Every solution of each twin, with no limit on their number. Threats and defensive variations are on by default.'
              ],
              [
                'Threads',
                'At most eight or the device’s available cores, with an isolated page; otherwise single-threaded.',
                'No thread count control.'
              ],
              [
                'Model',
                '18 Lite is the default; 19 Lite is also available.',
                'Popeye 4.103.'
              ]
            ]
          },
          'Choose shorter runs or fewer lines when iterating on a position. Increase time for a more complete search; additional time does not make a limited result a proof of completeness.'
        ]
      },
      'search-lifecycle': {
        title: 'Pause, reopen and reuse analysis',
        body: [
          {
            bullets: [
              'On first use, the engine downloads before searching. The switch or closing the panel stops computation and keeps the latest results. Reopen it to resume an interrupted analysis with the previous result visible.',
              'Results belong to the position and settings that produced them. Changing either can trigger a new search. Returning to a completed request can reuse the result; a different position never borrows the previous position’s score.',
              'Up to 80 positions per engine are saved on this device. The move tree is saved separately per editor; it is distinct from FEN History. It keeps up to 1000 positions, then drops the oldest side lines first. Clear cached evaluations under [Settings → Data Management](/settings?tab=data).'
            ]
          }
        ]
      },
      'move-tree': {
        title: 'Move tree, branches and annotations',
        body: [
          {
            bullets: [
              'Clicking an engine move adds only the continuation through the selected ply. Hover preview never changes the board. While the panel is open, use its first, previous, next and end controls to navigate the tree. Next follows the first child; End follows the main line.',
              'Right-click a tree move or use [[Shift]] + [[F10]]. Start an alternate line from the preceding position, promote a branch, or attach or clear `!`, `?`, `!!`, `??`, `!?` or `?!`.',
              'Delete the move with its descendants, remove the moves after it, or remove the moves before it. The last action makes that position the new root and keeps its continuations. **Restore last edit** reverses the last tree edit until you play or record another move.',
              'Free placements, removals and transformations are position edits and are shown separately from numbered moves. Only played engine continuations enter the tree; candidate lines can update without changing it.'
            ]
          }
        ]
      },
      'fairy-continuations': {
        title: 'Popeye continuations and solver limits',
        body: [
          'For enforced fairy play, move choices come from Popeye’s recorded solution moves, including captures, rebirths and other multi-stage effects. When more than one recorded move has the same starting and ending square, choose the intended continuation in the move dialog. Leave enforcement off to build or change the diagram freely.',
          'Twins have separate labels. The time limit or an interrupted run can leave solutions undiscovered. A run also stops after 16,384 recorded positions or 512 KB of solver output and keeps the solutions found so far; narrow the stipulation to see the rest.'
        ]
      },
      'variations-and-download': {
        title: 'Variations and download',
        body: [
          {
            bullets: [
              'Right-click a move and choose **New variation line**. The board returns to the position before that move and an empty line appears in the history. Play a move to fill it, or cancel it with its close button.',
              "The download icon saves your analysis. Stockfish produces a PGN file that other chess programs can open, with variations, annotations and the engine's lines for the current position. Popeye produces a text file with the position, stipulation and saved solver output."
            ]
          }
        ]
      },
      'engine-licenses-and-source': {
        title: 'Engine licenses and source',
        body: [
          'The engines have their own licenses and source code. Read the [Stockfish notice](/licenses/stockfish/NOTICE.txt), [Popeye notice](/licenses/popeye/NOTICE.txt) and [third-party licenses](/licenses/README.md). Popeye’s terms require distribution in its entirety, so its complete source archive is served with its notice.'
        ]
      }
    }
  },
  'fairy-chess': {
    title: 'Fairy Chess Studio',
    intro:
      '[Fairy Chess Studio](/fairy-chess) builds composition diagrams with neutral and rotated pieces, 162 named walks from the Popeye catalogue, stipulations, conditions and options, and solves them with Popeye 4.103. Its **Diagram** tab shares the board, toolbar and export of the standard editor; the **Problem** tab holds the stipulation, conditions, options and credits.',
    topics: {
      'symbols-tab': {
        title: 'Symbols tab',
        body: [
          {
            bullets: [
              'The first page holds **White and Black** rows; the second holds **Neutral** pieces and **Markers**. Use the dots below, arrow keys in the panel, or swipe left/right on a phone. Each colour row holds six orthodox shapes. A neutral piece belongs to both sides and is drawn half white, half black.',
              'The **rotation switch** (0°, 90°, 180°, 270°) turns every symbol in the palette. By convention an upside-down queen is a Grasshopper and an upside-down knight a Nightrider; other meanings belong in the stipulation or legend.',
              '**Markers** label squares with a circle, cross, square, triangle, asterisk or dame. Choose white, black or neutral beside the symbol page controls.',
              'Drag a symbol onto the board, or click it and then click a square.'
            ]
          }
        ]
      },
      'named-pieces-tab': {
        title: 'Named pieces tab',
        body: [
          {
            bullets: [
              'The catalogue holds the 162 walks of the English Popeye manual, including the six orthodox ones, shown as letter discs and paged in two rows. Use the dots, the arrows or a swipe to move between pages.',
              'The **White / Black / Neutral** switch sets the colour of the pieces you place.',
              "The family filter narrows the catalogue to leapers, riders, hoppers and other groups. The groups are ChessViewer's own, for browsing.",
              "**Search** matches a walk's name or Popeye code, such as `G` for Grasshopper or `N` for Nightrider.",
              '**Attributes** toggles any of 20 Popeye attributes, such as Royal, Chameleon, Kamikaze or Paralysing. Pieces placed while an attribute is on carry it.',
              'Walks with a conventional diagram glyph are drawn with it; the rest appear as their letter code and are explained in the printed legend. Two walks that share a glyph stay distinct in history, undo and export.'
            ]
          }
        ]
      },
      'fairy-fen': {
        title: 'Fairy FEN',
        body: [
          'The FEN box accepts Fairy FEN as defined by Joost de Heer: a `-` prefix marks a neutral piece and `*1`, `*2`, `*3` turn a piece 90°, 180° or 270° clockwise. Ordinary FEN letters keep their meaning, so `N` is always a knight.',
          {
            head: ['Piece', 'Fairy FEN'],
            rows: [
              ['White bishop', '`B`'],
              ['Black bishop', '`b`'],
              ['Neutral bishop', '`-B` or `-b`'],
              ['White bishop, turned 90°', '`*1B`'],
              ['Black queen, turned 270°', '`*3q`'],
              ['Neutral rook, turned 180°', '`-*2R` or `-*2r`'],
              ['Grasshopper (inverted queen)', '`*2Q`'],
              ['Nightrider (inverted knight)', '`*2N`']
            ]
          },
          'A placement-only FEN is enough for a diagram. Named walks, attributes and conditions are not part of Fairy FEN; they are kept in the Popeye problem. The board is 8 × 8.'
        ]
      },
      'problem-tab': {
        title: 'Problem tab',
        body: [
          {
            steps: [
              '**Stipulation**: type it, pick a preset from the list such as `#2`, `h#2`, `s#2`, `r#2`, `ser-h#5` or `h=2`, or switch to **Structured** to enter a Popeye SStipulation expression.',
              "**Conditions**: one or more per line with their parameters, for example `Circe RexInclusive Mirror` or `Imitator d4`. Abbreviations follow Popeye's own rules. The search field covers all 242 Popeye conditions with their parameter syntax. Each condition is a chip you can edit or remove.",
              '**Options**: solving options such as `SetPlay`, `Try` or `WhiteToPlay`, searchable across all 38 options.',
              '**Publication** (optional): author, title, source, remark and twins.',
              'Press **Apply to board**. The legend under the board then shows the stipulation, conditions and the named pieces in use.'
            ]
          }
        ]
      },
      'stipulations-and-parameters': {
        title: 'Stipulations, parameters and twins',
        body: [
          {
            bullets: [
              '`#2` asks for mate in two; `h#2` is a helpmate in two; `s#2` is a selfmate in two. Switch to **Structured** to enter `SStipulation`. The goal picker includes examples of 23 Popeye goal types, such as capture, circuit, proof game and A-to-B.',
              'In condition and option lists, a case-insensitive prefix works only when it uniquely identifies a name; an exact name wins. `madr` identifies Madrasi; `Circ` is ambiguous. Use the code button beside the search field when pasting several entries or detailed parameters. Popeye checks parameter syntax and compatibility when solving.',
              'Add author, title, source and a remark under **Publication**. Enter one twin per line or start from a template. The twin picker includes 13 twinnings plus `ZeroPosition`. Applying the problem updates the legend; expand it to see the fairy pieces or twins when available.'
            ]
          }
        ]
      },
      'popeye-files': {
        title: 'Popeye files',
        body: [
          '**Import** and **Save** sit in the studio header. Import reads Popeye `.inp` and `.txt`, Olive `.olv` and `.fen` files; Save asks for the format, Popeye `.inp` or Olive `.olv`, and downloads the applied problem. A Popeye input file looks like this:',
          { pre: POPEYE_INPUT },
          {
            bullets: [
              'Pieces, Forsyth placement, stipulation, conditions, options, authorship, remarks and twins are preserved. In Popeye notation `S` is the knight and `N` the Nightrider.',
              'One 8 × 8 problem in English, German or French opens on the board. German and French problems keep their language: editing and **Save** write them back in German or French, while Popeye solves the English translation made with its own tables.',
              'A file with several problems opens as a collection: a bar above the tabs lists every problem with its author and stipulation and has previous and next buttons. Total invisible pieces have no square, so their number is kept as a remark, edited in **Problem** and given to Popeye. A problem that cannot be read stays in the list as **Cannot be shown**.',
              'Twins are solved by Popeye; the first solution of each twin shows its label, such as `b) wQd1-->c1`.'
            ]
          }
        ]
      },
      'composition-round-trip': {
        title: 'From composition to file and back',
        body: [
          {
            steps: [
              'Import a position or place the named walks and attributes needed for the intended rules. Palette changes apply to pieces you place after the change; pieces already on the board keep their identity.',
              'Fill out the Problem tab, then **Apply to board**. Open analysis to solve the applied problem and inspect its move variations.',
              'Use **Save** to keep a portable file: `.inp` for Popeye, `.olv` for Olive. When an imported Olive problem is saved again as `.olv` with the same position, stipulation, options and twins, its solution and keywords are kept, also after the page is reloaded. Highlights, arrows and turned symbols are saved in both formats. Import works up to 1 MB. For a collection, switch problems using the chooser or previous/next arrows; use Save to export the problem on the board.',
              'Use an image for appearance and an `.inp` file for the original rules. When publishing, check the printed piece count, conditions, credits and legend separately from the solver’s result.'
            ]
          }
        ]
      },
      'export-sharing-and-latex': {
        title: 'Export, sharing and LaTeX',
        body: [
          {
            bullets: [
              'PNG, JPEG and SVG exports include the legend, conditions and credits. SVG also embeds the source notation. You can turn the printed problem details off in Export Settings.',
              'Share links keep the position in the part of the address after `#`, which browsers never send to a server.',
              'In [LaTeX Studio](/latex) fairy positions use the `diagram` package, which supports neutral and rotated pieces. LaTeX uses its own glyph mapping and may omit or approximate symbols it cannot represent; use an image when the exact diagram artwork matters.',
              'Database search is disabled for fairy positions, because Lichess and ChessDB only understand orthodox FEN.'
            ]
          }
        ]
      },
      limits: {
        title: 'Limits',
        body: [
          'You can place pieces freely in the editor. Conditions take effect when Popeye solves the problem. Use a named walk when its exact moves matter. The 8 × 8 board supports quarter-turn symbols; arbitrary angles, free text labels and other board sizes are outside this editor.'
        ]
      }
    }
  },
  export: {
    title: 'Image export',
    intro:
      'Press the download button above the board to open the [export page](/export). It has two tabs: Board Style and Export Settings.',
    topics: {
      'board-style': {
        title: 'Board Style',
        body: [
          {
            bullets: [
              '**Presets** holds 20 colour themes, including a black-and-white Print theme. **Custom** gives you a live color picker. Choose the light or dark square to edit its hue, saturation and brightness. To save the pair, use the add tile on the last Presets page; name it (up to 10 characters) and choose Save. Custom preset tiles can be edited or deleted.',
              '**Hatched dark squares** draws dark squares as diagonal lines, the classic look of printed problem books.',
              '**Piece set** switches between 20 piece designs. The choice applies to the board, previews and every export.'
            ]
          }
        ]
      },
      'appearance-and-print': {
        title: 'Coordinates, frames, and the size on paper',
        body: [
          {
            bullets: [
              '**Show Coordinates** controls rank and file labels. **Board Frame** toggles the thin outline. The coordinate border and any printed problem details add to the total image dimensions; the centimeter size refers to the playable board.',
              '**Arrows and Highlights** appears when you drew marks on the editor board. Untick it to export the diagram without them.',
              'The single export preview inherits the orientation from the editor. To change it, flip the editor board before opening Download / Export. The position’s square names stay the same.',
              'For a Popeye problem, turn off **Print the problem details below the diagram** for a board-only image. The caption normally prints the composition details with its legend. SVG retains the source notation in its metadata.',
              'PNG and JPEG include print resolution metadata. SVG is vector artwork: set the physical width in the publishing tool if it imports the SVG at a different size.'
            ]
          }
        ]
      },
      'export-settings': {
        title: 'Export Settings',
        body: [
          {
            steps: [
              'Tick one or more **formats**: PNG (lossless, best for print), JPEG (smaller files) or SVG (vector, scales to any size).',
              'Pick the **quality**: 1× is 300 DPI, 2× 600, 3× 900 and 4× 1200 DPI. Higher quality increases raster pixel dimensions at the same board width. SVG artwork stays vector.',
              'Choose the printed **board size**: 4, 6 or 8 cm, or type any size between 4 and 8 cm.',
              'Optionally name the files. Separate names with commas to name each format, for example `image1, vector1`. Empty names become `chessboard`.',
              'Optionally turn on **Folder Name** to keep the files together. Chrome and Edge ask where to create the folder; other browsers download it as a ZIP archive. With several formats or a folder, **Download ZIP** packs the files into one archive.',
              'Press **Download**. If one format cannot be made, the others still download and a message explains what went wrong. Batch export has separate progress and pause controls.'
            ]
          }
        ]
      },
      'formats-and-sizes': {
        title: 'Formats and sizes',
        body: [
          {
            head: ['Quality', 'DPI', '4 cm board', '6 cm board', '8 cm board'],
            rows: [
              ['1×', '300', '472 px', '709 px', '945 px'],
              ['2×', '600', '945 px', '1,417 px', '1,890 px'],
              ['3×', '900', '1,417 px', '2,126 px', '2,835 px'],
              ['4×', '1,200', '1,890 px', '2,835 px', '3,780 px']
            ]
          },
          'Sizes are for the board alone; coordinates add a narrow border. PNG and JPEG files carry their DPI, so word processors and print tools place them at the chosen physical size. SVG embeds the piece artwork, so the file opens anywhere without extra assets. Popeye compositions can print their credits and legend beneath the board.'
        ]
      },
      'file-delivery': {
        title: 'Individual files, folders and ZIP archives',
        body: [
          'The file-name hint states the order of selected formats. With multiple formats, provide one name per format in that order, or leave the names empty to use the default. Remove characters flagged by the file-name field and check the output list before downloading.',
          '**Download** saves individual files unless **Folder Name** is enabled. With folder delivery enabled, choose a parent folder when supported. Use **Download ZIP** to package the outputs into a single archive. If a browser blocks repeated downloads, ZIP is the simplest alternative.'
        ]
      },
      'copy-instead-of-download': {
        title: 'Copy instead of download',
        body: [
          'The **Copy** button above the board puts a PNG of the current diagram on the clipboard, ready to paste into a document, chat or slide.'
        ]
      }
    }
  },
  batch: {
    title: 'Batch export',
    intro:
      'The [Advanced](/advanced-fen) page exports up to 10 positions in one job, with shared or individual settings. Download just the active diagram or package the entire set as a ZIP for a worksheet, article or course.',
    topics: {
      'add-positions': {
        title: 'Add positions',
        body: [
          {
            bullets: [
              'Open the page with **Advanced** above the FEN box, or press **Add** in the FEN toolbar to send the current position to the batch.',
              'On **Positions**, paste one FEN, Fairy FEN or Popeye problem per card. A new empty card appears when every card is filled, up to 10. A green dot marks a valid position; the clipboard icon pastes into a card and the star saves it to favourites.',
              'Each card names its format and a Popeye card summarises the stipulation, conditions, pieces and twins. A Popeye problem takes the full width and keeps its line breaks.',
              '**Import** reads a `.inp`, `.txt` or `.fen` file. **Clear all** asks you to press once more before it empties the batch.'
            ]
          }
        ]
      },
      'import-and-validation': {
        title: 'Bulk import, duplicate checks and invalid positions',
        body: [
          {
            bullets: [
              'Import a file up to 1 MB: use one FEN or Fairy FEN per line, or complete Popeye problem blocks. The batch adds new valid positions until its 10-position limit. It reports skipped imports.',
              'Invalid cards can remain in the position list so you can repair their input, but preview and export use only valid positions. The LaTeX handoff also uses the valid set.',
              'Removing a card removes it from this batch. A position that is already starred can still be managed independently in History.'
            ]
          }
        ]
      },
      'preview-and-export': {
        title: 'Preview and export',
        body: [
          {
            steps: [
              'Open **Preview / Export** → **Board Style & Preview**. The player steps through every position, automatically or with the arrows, so you can check the batch before downloading.',
              'Pick the colour preset, hatched dark squares and piece set for the position on screen. Each position can have its own style; **Apply to All Positions** copies the current colours, pieces, coordinates, frame, orientation and export settings to every position.',
              'On **Export Settings**, choose formats, quality and board size exactly as on the single export page, then download the ZIP. If a file cannot be made, the ZIP still holds every other file and a message names the one that is missing.'
            ]
          }
        ]
      },
      'playback-and-styling': {
        title: 'Playback, per-position settings and shared style',
        body: [
          'Use Previous or Next to inspect a position without waiting, or Play to cycle automatically. Change the seconds in the playback bar to adjust the interval. The preview board can be edited; this updates the selected position in the batch.',
          'With **Apply to all positions** off, changes apply to the position you are viewing. Turn it on to use the current settings across the batch, then recheck any individually styled diagrams. The active diagram is identified by its position counter.'
        ]
      },
      'smart-file-naming': {
        title: 'Smart naming and active versus ZIP download',
        body: [
          {
            bullets: [
              'Enter `Tactic` to produce `Tactic-1`, `Tactic-2`, and so on in batch order.',
              'Enter `Sicilian[1-4], Trap[5-6]` to number the first group from `Sicilian-1` through `Sicilian-4` and the second from `Trap-1`. The form previews the name for the active diagram.',
              '**Download Active** exports only the position in the preview, in the selected formats. **Download ZIP** packages all valid positions. With several formats selected, each position can produce several files.'
            ]
          }
        ]
      },
      'send-the-batch-to-latex': {
        title: 'Send the batch to LaTeX',
        body: [
          'Under the preview, **Open all in LaTeX Studio** hands every valid position to the LaTeX Studio. A project that still holds only the untouched starting position is replaced; otherwise the positions are appended and duplicates are skipped.'
        ]
      }
    }
  },
  latex: {
    title: 'LaTeX Studio',
    intro:
      '[LaTeX Studio](/latex) turns up to 100 positions into LaTeX for books, bulletins and problem collections. It writes the source in your browser; you compile it with pdfLaTeX or on Overleaf.',
    topics: {
      workflow: {
        title: 'Workflow',
        body: [
          {
            steps: [
              'On **Diagrams**, add positions and their details.',
              'On **Document**, pick the layout, caption style, size and output type.',
              'On **Export**, check the preview, then download the `.tex` file or copy the code.',
              'Compile it with the commands shown on the Export tab.'
            ]
          }
        ]
      },
      'diagrams-tab': {
        title: 'Diagrams tab',
        body: [
          {
            bullets: [
              'The list on the left shows every diagram in print order, with search by author, stipulation or FEN.',
              '**Add** opens a dialog for positions from text or file. Inside it, **From history** adds saved positions.',
              'The editor on the right sets the FEN, the caption style for this diagram, the stipulation, award, author (`Surname, First name`, several separated by `;`) and source. **Use for all diagrams** copies them to every diagram.',
              '**Solution** holds the caption, a remark and the solution, which is printed in the Solutions section.',
              'With the Annotated board layout, **Marks** takes squares such as `e4 d5`, circled squares and arrows such as `e2-e4 g1-f3`.',
              'The arrows above the editor move to the previous or next diagram, reorder it, duplicate it or delete it.'
            ]
          }
        ]
      },
      'bulk-import-and-history': {
        title: 'Add diagrams from text, file, history or batch',
        body: [
          {
            bullets: [
              'Open **Add** to paste one position or a list, open a position file, or add the starting position. The dialog shows how many positions it recognized and how many fit.',
              'For FEN and Fairy FEN, enter one line per position with optional pipe-separated credits, for example `4k3/8/8/8/8/8/8/4K3 w - - 0 1 | Loyd, Sam | Example | #2`.',
              'Paste complete Popeye blocks with line breaks; author, source and stipulation are read into the caption fields when available. The **From history** picker can add saved positions without retyping the notation.',
              '**Open all in LaTeX Studio** in Batch export sends valid diagrams into the project. A pristine starter project is replaced; otherwise the handoff appends new positions within the 100-diagram limit.'
            ]
          }
        ]
      },
      'captions-and-metadata': {
        title: 'Problem credits, game captions, and solutions',
        body: [
          'Use problem metadata for stipulation, award, composer and source. The expanded fields include dedication, after, version, conditions and twins. Game-style captions have White, Black, event and date fields. Use **Solution** for a caption, remark and solution text; turn on **Solutions section** to print solutions at the end.',
          'Each diagram can keep the document caption style or override it independently. Use **Use for all diagrams** only after checking the source diagram’s credits. Reorder diagrams with Move earlier/later; the list order is the print order.'
        ]
      },
      'diagram-marks': {
        title: 'Per-diagram orientation, highlights, circles and arrows',
        body: [
          'Flip a diagram without rewriting the FEN where supported. The Problem diagram layout always prints White at the bottom, without coordinates, and prints the piece count beside the stipulation. On the **Annotated board** layout, use squares such as `e4 d5` for highlights, `f7` for a circle, or pairs such as `e2-e4 g1-f3` for arrows. Give each type its own color. Correct any square or arrow that the editor flags before exporting.',
          'Document boards use the standard black-and-white Print style. The preview shows package glyphs on a paper sheet; run the generated source in LaTeX and check the final PDF before publishing.'
        ]
      },
      layouts: {
        title: 'Layouts',
        body: [
          {
            head: ['Layout', 'Package', 'Best for'],
            rows: [
              ['Classic board', '`skak`', 'Plain diagrams with coordinates.'],
              [
                'Annotated board',
                '`chessboard`',
                'Arrows, highlights, circles, coordinates and side to move.'
              ],
              [
                'Problem diagram',
                '`diagram`',
                'Hatched problem-book boards with author, source, award, stipulation and piece count. The only layout for fairy positions.'
              ]
            ]
          }
        ]
      },
      'caption-styles': {
        title: 'Caption styles',
        body: [
          {
            head: ['Style', 'Text around the board'],
            rows: [
              [
                'Problem',
                'Number and credits above; (white+black) bottom-left, stipulation bottom-right.'
              ],
              [
                'Study',
                'Number and credits above; stipulation and piece count centred below.'
              ],
              [
                'Game',
                'White, Black, event and date above; caption and side to move below.'
              ],
              ['Plain', 'Only the number above and the stipulation below.'],
              ['Classic', 'Everything stacked under the board.']
            ]
          },
          'The Document tab sets the default style; each diagram can override it.'
        ]
      },
      'document-tab': {
        title: 'Document tab',
        body: [
          {
            bullets: [
              '**Board size**: Tiny, Small, Normal or Large. **Diagrams per row**: 1 to 4, subject to the layout. A layout check warns when a board is wider than its column and suggests a column count that fits.',
              '**Number the diagrams** prints No. 1, No. 2 and so on; **Solutions section** lists every solution at the end. Classic and Annotated board layouts can show coordinates and piece count. Annotated board also offers the side-to-move marker.',
              'For a full document: title, document author, paper (A4, A5, Letter), font size (10, 11, 12 pt), class (article, report, book) and margins from 5 to 50 mm.'
            ]
          },
          {
            head: ['Output', 'What you get'],
            rows: [
              [
                'Document',
                'A complete .tex file from \\documentclass to \\end{document}. Compiles as it is.'
              ],
              [
                'Snippet',
                'Only the \\usepackage line and the diagrams, to paste into your own document.'
              ],
              [
                'Figure',
                'A standalone document cropped to the diagrams, for a PDF figure.'
              ]
            ]
          }
        ]
      },
      'export-tab': {
        title: 'Export tab',
        body: [
          {
            bullets: [
              'The counters show the number of diagrams, lines and kilobytes.',
              'Set the **file name**, then **Download** the `.tex` file or **Copy** the code.',
              '**Preview** draws the diagrams on a paper sheet; **Code** shows the syntax-coloured source.',
              '**Install** and **Compile** show the exact `tlmgr install` and `pdflatex` commands for your layout and output.'
            ]
          }
        ]
      },
      'compile-the-document': {
        title: 'Compile the document',
        body: [
          {
            bullets: [
              '**Without installing anything**: create a project on Overleaf, paste the Document output and compile. Use the required package for the selected layout.',
              '**TeX Live or TinyTeX**: run the install command from the Export tab, then `pdflatex chess-diagrams.tex`.',
              '**MiKTeX** (Windows) installs missing packages on first use. **MacTeX** (macOS) already contains them.',
              'Check package paths with `kpsewhich skak.sty chessboard.sty diagram.sty`; every file must print a path.'
            ]
          }
        ]
      },
      projects: {
        title: 'Projects',
        body: [
          {
            bullets: [
              'The project is saved in your browser automatically and is still there on your next visit.',
              '**Projects → Save project** downloads it as a `.json` file and **Open project** loads one back. **New project** starts an empty project.',
              '**Undo** reverses deleting a diagram, starting a new project or opening a file.'
            ]
          }
        ]
      },
      'project-library': {
        title: 'Saved projects, library, and project JSON',
        body: [
          '**Projects → Saved projects** lists saved projects on this device. Switch projects there, or use Delete and Restore inside the library. **New project** starts a separate project. **Save project** exports editable JSON; **Open project** imports a project JSON as a separate project. A `.tex` export is publishing output and cannot replace a project backup.',
          'Keep a project JSON for each publication you need to move or recover. The library is local to the browser; signing in does not put those saved projects on another device.'
        ]
      },
      'safe-output': {
        title: 'Safe output',
        body: [
          'Text fields are escaped for LaTeX, so you can type `#2`, `50%` or `R&D` as they are. Invalid positions are listed as skipped; fix their notation before exporting the final document. Detail fields hold up to 500 characters and solutions up to 2,000.'
        ]
      }
    }
  },
  history: {
    title: 'History and favorites',
    intro:
      'ChessViewer remembers the positions you work with. [History](/fen-history) lets you find, reload and organise them.',
    topics: {
      lists: {
        title: 'Lists',
        body: [
          {
            bullets: [
              "**Active** holds your recent positions, newest first, with no fixed limit. They are stored in this browser's IndexedDB.",
              '**Favorites** holds positions you starred with Save or the star on a card. Favourites are never archived or trimmed.',
              '**Archive** keeps older positions out of the way. Reactivate one to bring it back to Active. Nothing is removed from it unless you delete it yourself.'
            ]
          }
        ]
      },
      status: {
        title: 'Status',
        body: [
          {
            head: ['Badge', 'Meaning'],
            rows: [
              ['Fresh', 'Used in the last 7 days'],
              ['Aging', 'Last used 7 to under 30 days ago'],
              ['Stale', 'Not used for 30 days or more'],
              [
                'Archived',
                'Eligible positions unused for 90 days move to Archive automatically'
              ]
            ]
          }
        ]
      },
      'autosave-and-duplicates': {
        title: 'Autosave and duplicates',
        body: [
          {
            bullets: [
              'While you edit, one **Draft** card per editing session is updated in place a few seconds after your last change. Thirty edits never create thirty cards.',
              'Saving a position that is already in History updates that card instead of adding a copy. Two positions count as the same when pieces, side to move, castling and en passant match; move counters are ignored. Popeye problems also compare stipulation, conditions and options.',
              'Pressing **Save**, starring a card or adding a title or note turns a draft into a permanent card that autosave never overwrites.'
            ]
          }
        ]
      },
      'drafts-versus-move-tree': {
        title: 'Drafts, permanent cards and the move tree',
        body: [
          'A working draft follows repeated edits in the same session. A deliberate save or an edited title, note or tag turns it into a reusable card. Later edits can create another draft without replacing that card. Reopening a card starts from its position, without reconstructing the original analysis tree.',
          'Keep both if you need both: save the position in History, and export the Stockfish analysis as PGN or the Popeye result as text from the analysis panel.'
        ]
      },
      'find-a-position': {
        title: 'Find a position',
        body: [
          {
            bullets: [
              'Filter by **status**, **type**, **tag**, by **source** (Manual Input, Export, Drag & Drop) and by a **From** / **To** date range. Sort by recent activity, creation date or title.',
              '**Search** matches the FEN, your title, notes and tags, and the author, title, stipulation and conditions of Popeye problems.',
              '**Load** opens the position in the editor; standard positions open on Standard and fairy positions on Fairy chess.'
            ]
          }
        ]
      },
      'card-actions': {
        title: 'Load, copy, tag and select positions',
        body: [
          {
            bullets: [
              '**Load** opens an active card in the corresponding editor. Use the copy icon for its underlying FEN or Popeye notation. The pencil edits a card’s title, notes and tags; limits are 120 characters for a title, 4,000 for notes and 16 tags of up to 32 characters each.',
              '**Archive** hides a card from the active list. In Archive, use **Reactivate** to bring it back or **Delete** to remove it from normal use. Deleting is separate from un-starring a favorite.',
              'Use the card checkboxes to act on a group. Available commands depend on the current list. Export selected cards for a small transfer, or export the full history for a backup.'
            ]
          }
        ]
      },
      'details-for-composers': {
        title: 'Details for composers',
        body: [
          {
            bullets: [
              'Every card shows its type, piece count and, for Popeye problems, the author, title, stipulation and conditions.',
              'Use the pencil to add your own **title**, **notes** and **tags**, such as tourney names, ideas or version remarks.',
              'Select cards to favorite, archive, reactivate or export them in one step. **Export** saves a JSON file and **Import** merges it back without overwriting existing positions.'
            ]
          }
        ]
      },
      'sync-between-devices': {
        title: 'Sync between devices',
        body: [
          {
            bullets: [
              'When you are signed in, every card syncs on its own. Changes to different fields on different devices, such as a title on one and tags on another, are combined.',
              'If the same field changes on two devices before they sync, every device settles on the same version and the other one is kept on the card. A **Conflict** badge lets you use it, keep a different position as its own card, or dismiss it.',
              'Archive and deletion state are tracked in sync so a stale offline copy does not simply resurrect a removed card. Use Archive when you want to be able to reactivate a position later.'
            ]
          }
        ]
      }
    }
  },
  settings: {
    title: 'Settings and account',
    intro:
      '[Settings](/settings) holds your preferences, your data and, if you sign in, your account and security.',
    topics: {
      'settings-pages': {
        title: 'Settings pages',
        body: [
          {
            head: ['Page', 'What it controls'],
            rows: [
              ['Account', 'Display name, account details and cloud sync.'],
              [
                'Appearance & Accessibility',
                'Light, Dark or System theme; Default or High contrast; colour vision mode (deuteranopia, protanopia, tritanopia), reduced motion and drag sensitivity.'
              ],
              [
                'Board Style',
                'Square colours and piece set for the board and exports.'
              ],
              [
                'Security',
                'Two-factor authentication, password changes, signing out of every device and recent security activity. Signed-in accounts only.'
              ],
              [
                'Data Management',
                'Storage used per category with its own Clear button, JSON backup export and import, clear FEN history or reset all data.'
              ]
            ]
          }
        ]
      },
      'device-preferences': {
        title: 'Theme, contrast, motion and drag sensitivity',
        body: [
          '**System** follows your operating system’s theme. **High contrast** makes app controls easier to distinguish. Color vision modes preview the interface with deuteranopia, protanopia or tritanopia; exported diagrams are unaffected. Board Style is separate from the app’s light or dark appearance.',
          'Choose system motion, reduced motion, or full motion. Drag sensitivity ranges from Low (ignore stray touches) to High (pick up sooner); use click or tap placement if a gesture is difficult.'
        ]
      },
      'accounts-and-sync': {
        title: 'Accounts and sync',
        body: [
          {
            bullets: [
              'An account is optional. Create one under [Sign Up](/auth/sign-up) to sync history and settings across devices; eligible local history and preferences can be uploaded when you first sign in. Sync does not move downloaded files or the whole browser workspace.',
              'Data is stored in Supabase with row-level security: only your account can read or write your rows.',
              'Turn on **two-factor authentication** under Security for extra protection. Sign-in then asks for a code from your authenticator app.',
              'To delete your account and all cloud data, use **Delete Account** under Account, or email {email}.'
            ]
          }
        ]
      },
      'account-management': {
        title: 'Account profile, email and password recovery',
        body: [
          {
            bullets: [
              '[Sign Up](/auth/sign-up) to create an account, then verify the email address. If you cannot sign in, open [Forgot password](/auth/forgot-password) and use the link sent to your email to set a new password.',
              'In Account, edit your display name with the pencil. To change the email address, use **Update Email** and follow the link at the new address. The current address remains in use until the change is confirmed.',
              '**Account Details** shows sign-in method, membership date, last sign-in, user ID and support verification ID. Use the support verification ID when requested by support.'
            ]
          }
        ]
      },
      'two-factor-recovery': {
        title: 'Two-factor authentication, recovery codes and sessions',
        body: [
          {
            bullets: [
              'Enable two-factor authentication in **Security**. Add the account to an authenticator app, then enter its verification code to finish setup.',
              'Keep the recovery codes in a safe place. If the authenticator is unavailable, choose the recovery code option when verifying sign-in. A used code cannot be used again.',
              'Under **Recent activity** review the latest security events, such as password changes or unsuccessful sign-ins. If you see an unfamiliar event, use **Sign out everywhere** and change your password.'
            ]
          }
        ]
      },
      backups: {
        title: 'Backups',
        body: [
          {
            bullets: [
              '**Export Data** downloads a JSON backup of your boards, history and preferences from this browser.',
              '**Import Data** restores a backup: saved settings in the file replace the current ones, and history is merged with what is already saved.',
              'Clearing this site’s browser data can remove work beyond what the account syncs. Export a backup and save your LaTeX projects separately first.'
            ]
          }
        ]
      },
      'backup-scope': {
        title: 'What a backup and cloud sync include',
        body: [
          {
            head: ['Item', 'How to keep or transfer it'],
            rows: [
              [
                'History and favorites',
                'Account sync, History JSON, or Settings → Export Data.'
              ],
              [
                'Supported preferences',
                'Account sync or Settings JSON backup.'
              ],
              [
                'LaTeX projects',
                'Save project JSON for each project. The project library does not sync with your account.'
              ],
              [
                'Engine evaluations',
                'Local cache. Save important results with the analysis download action.'
              ],
              [
                'PNG, JPEG, SVG and ZIP files',
                'Keep the downloaded files in your own folders or backup.'
              ]
            ]
          },
          'Settings imports accept JSON backups up to 64 MB. Refresh after restoring settings or clearing a category so the open app reloads its preferences. Clearing **Board & display** also clears cached engine results. Save backups before clearing data.'
        ]
      }
    }
  },
  notation: {
    title: 'Position notation',
    intro:
      'Use FEN to describe an orthodox position, Fairy FEN to add visual symbols, and Popeye input to preserve a full composition with rules and credits.',
    topics: {
      'fen-fields': {
        title: 'The six FEN fields',
        body: [
          { pre: START_POSITION },
          {
            head: ['Field', 'What to enter'],
            rows: [
              [
                '1. Placement',
                'Eight ranks separated by /, from rank 8 to rank 1. Read each rank from file a to h. Digits 1–8 represent consecutive empty squares.'
              ],
              ['2. Side to move', '`w / b`'],
              [
                '3. Castling',
                'K and Q are White’s kingside and queenside rights; k and q are Black’s. Use - for none.'
              ],
              [
                '4. En passant',
                'The target square on rank 3 or 6, or - for none. The target is the square passed over, not the pawn’s current square.'
              ],
              [
                '5. Halfmove clock',
                'Plies since a capture or pawn move; begins at 0.'
              ],
              [
                '6. Fullmove number',
                'Begins at 1 and increments after Black’s move.'
              ]
            ]
          },
          'Use `K Q R B N P` for White and `k q r b n p` for Black. Placement alone is accepted for diagrams, with `w - - 0 1` filled in. When supplying metadata, supply all six fields. The board editor accepts positions for illustration even when the engine cannot analyze them as a legal game position.'
        ]
      },
      'worked-examples': {
        title: 'Worked examples',
        body: [
          'In this en passant example, White’s pawn is on e5, Black’s is on d5 after a two-square move, and White can capture on d6. Paste the same line in the editor to inspect the fields.',
          { pre: EN_PASSANT_POSITION },
          'In this Fairy FEN example, the `-*2Q` token is one square: a neutral queen glyph rotated 180° on e5. It carries no movement rule.',
          { pre: FAIRY_POSITION }
        ]
      },
      'choose-notation': {
        title: 'FEN, Fairy FEN, Popeye and PGN',
        body: [
          {
            head: ['Format', 'What it preserves', 'Where to use it'],
            rows: [
              [
                'FEN',
                'One orthodox position and its move metadata.',
                'Standard, History, image export, batch, LaTeX.'
              ],
              [
                'Fairy FEN',
                'One position with neutral, rotated or marker glyphs.',
                'Fairy Chess Studio, History, image export, batch, LaTeX with the fairy layout.'
              ],
              [
                'Popeye .inp, Olive .olv',
                'Problem rules, named walks, attributes, twins, and credits alongside the position.',
                'Fairy Chess Studio/Popeye and supported diagram importers.'
              ],
              [
                'PGN',
                'A sequence of chess moves and optional variations/annotations.',
                'Download from Stockfish analysis. The FEN field expects a position string, not PGN.'
              ]
            ]
          },
          'ChessViewer’s Fairy FEN is a diagram notation. Fairy-Stockfish’s variant FEN uses a different convention; arbitrary variant letters do not define a named piece here.'
        ]
      },
      'input-limits': {
        title: 'Validation and input limits',
        body: [
          {
            bullets: [
              'Each rank must add up to eight squares. Check for seven slashes and the correct letter case.',
              'Side to move must be `w` or `b`. Castling flags cannot repeat; en passant accepts `-` or a file from a to h followed by 3 or 6.',
              'The halfmove clock is a nonnegative integer. The fullmove number must be at least 1.',
              'Position limits are 93 characters for FEN, 285 for Fairy FEN and 32,768 for an individual Popeye problem. The **Import** buttons have separate file size limits.'
            ]
          },
          'In a Popeye `Pieces` declaration use `S` for the knight and `N` for the Nightrider. In ordinary FEN or Fairy FEN the knight is `N`. See [Popeye files](/docs/fairy-chess) for an importable example.'
        ]
      }
    }
  },
  shortcuts: {
    title: 'Keyboard and touch',
    intro:
      'Every editor works without a mouse. On macOS use [[Cmd]] where the table says [[Ctrl]]. Shortcuts are ignored while you type in a text field.',
    topics: {
      editor: {
        title: 'Editor',
        body: [
          {
            head: ['Keys', 'Action'],
            rows: [
              ['[[Ctrl]] + [[Z]]', 'Undo'],
              ['[[Ctrl]] + [[Y]] or [[Ctrl]] + [[Shift]] + [[Z]]', 'Redo'],
              ['[[←]] and [[→]], with analysis open', 'Previous and next move'],
              [
                '[[↑]] and [[↓]], with analysis open',
                'Start and end of the line'
              ],
              ['[[F]]', 'Flip the board'],
              ['[[Delete]] or [[Backspace]]', 'Remove the selected piece'],
              ['[[Esc]]', 'Cancel the current selection or close a dialog']
            ]
          }
        ]
      },
      board: {
        title: 'Board',
        body: [
          {
            head: ['Keys', 'Action'],
            rows: [
              ['[[Tab]]', 'Move focus to the board'],
              ['Arrow keys', 'Move the cursor between squares'],
              [
                '[[Enter]] or [[Space]]',
                'Pick up the piece under the cursor, then place it'
              ],
              [
                '[[Delete]] or [[Backspace]]',
                'Remove the piece under the cursor'
              ],
              ['[[Esc]]', 'Put a picked-up piece back']
            ]
          },
          'A screen reader announces the full position and every change. A palette piece can be picked up with [[Enter]] and placed on the board with the same keys.'
        ]
      },
      palette: {
        title: 'Palette shortcuts',
        body: [
          {
            head: ['Keys', 'Action'],
            rows: [
              [
                '1–6',
                'Choose king, queen, rook, bishop, knight, pawn. The current color is retained.'
              ],
              [
                '7–0 in Fairy',
                'Choose circle, cross, square, triangle (7, 8, 9, 0). Asterisk and dame are in the palette.'
              ],
              [
                'C / Shift+C',
                'Cycle color forward / backward. Fairy also includes Neutral.'
              ],
              [
                'R / Shift+R in Fairy',
                'Rotate the selected symbol clockwise / counterclockwise.'
              ],
              [
                'Shift+F10 on a move',
                'Open the move’s variation and annotation menu.'
              ]
            ]
          },
          'A palette shortcut moves focus to the board. Use the arrow keys and Enter or Space to place the selected piece.'
        ]
      },
      'touch-and-pointer': {
        title: 'Touch, pointer and keyboard alternatives',
        body: [
          {
            bullets: [
              'Tap or click a palette piece and then a square. To move something already on the board, activate it, then activate its destination. Activate the source again to cancel. Selecting a palette piece allows repeated placement.',
              'Use Highlight or Arrow mode with clicks, taps, or keyboard activation. Dragging is optional for both placing pieces and drawing arrows.',
              'Use Tab to step between controls and Shift+Tab to go back. The board itself is a single tab stop; arrows then move between squares in the displayed orientation. Standard page scrolling resumes when focus leaves the board or other arrow-controlled inputs.',
              'Use Escape to close a dialog or exit a board tool. Dialog focus returns to the control you used to open it. See [Appearance & Accessibility](/settings?tab=appearance) for contrast, motion and touch sensitivity.'
            ]
          }
        ]
      }
    }
  },
  troubleshooting: {
    title: 'Troubleshooting',
    intro:
      'Find a fix by what you see on screen. Use the named controls to follow the steps.',
    topics: {
      'board-does-not-update': {
        title: 'The board does not update or a piece will not move',
        body: [
          {
            bullets: [
              'When the notation is invalid, the board can still show the last valid position. Check the error under the field and use the [six-field reference](/docs/notation).',
              'Check which colour is to move and whether **Enforce chess rules** is on. Turn it off beside the board or in Engine settings if Computer analysis is open. Press [[Escape]] to leave Erase, Highlight or Arrow mode before moving pieces.',
              'If a drag scrolls the page, tap a piece and then its destination, or focus the board and use its [keyboard controls](/docs/shortcuts). [Drag sensitivity](/settings?tab=appearance) changes how readily dragging starts.'
            ]
          }
        ]
      },
      'engine-does-not-start': {
        title: 'The engine does not start or reports incomplete results',
        body: [
          {
            bullets: [
              'Check the panel’s power switch and allow the engine files to finish downloading on first use. Try again on a stable connection if loading fails.',
              'Stockfish expects an orthodox position suitable for analysis. Check the kings, pawns, whose turn it is and the move metadata. For a fairy composition open Fairy Chess Studio and apply the problem before starting Popeye.',
              'For an incomplete Popeye search, check its time limit. A parser or solver error is different from a completed search with no solutions. Start with a simple stipulation, then add conditions and options one at a time to isolate an input problem.',
              'If the device struggles, start with a shorter time, fewer candidate lines or less memory. See [engine settings and output](/docs/engines).'
            ]
          }
        ]
      },
      'popeye-import-problems': {
        title: 'A Popeye file will not load or solve',
        body: [
          {
            bullets: [
              'Check that the file contains complete problem blocks and is at most 1 MB. In a multi-problem file, choose another entry if the current composition uses pieces the editor cannot display.',
              'A previewable diagram can still contain unsupported solver instructions or invalid parameters. Use the full condition or option name to resolve ambiguous prefixes. In Popeye pieces, check `S` for knight and `N` for Nightrider.',
              'The **Problem** form does not change the board until you press **Apply to board**. For engine movement rules, choose a named walk instead of rotating a visual symbol.'
            ]
          }
        ]
      },
      'clipboard-and-downloads': {
        title: 'Clipboard, downloads or folders are blocked',
        body: [
          {
            bullets: [
              'Paste text directly with [[Ctrl]]/[[Cmd]] + [[V]] if the clipboard button cannot read it. For a diagram, use PNG download if image copying is unavailable; for sharing, select and copy the link shown in the dialog.',
              'If the browser blocks multiple automatic downloads, choose **Download ZIP**. If folder access is unavailable, use ZIP and extract it where you want the files.',
              'If a printed board is the wrong size, disable the print dialog’s fit-to-page scaling and verify the width in the layout tool. For SVG, set the physical width in that tool.'
            ]
          }
        ]
      },
      'latex-compile-errors': {
        title: 'LaTeX output skips a board or does not compile',
        body: [
          {
            bullets: [
              'Check the list of skipped diagrams for invalid notation. For fairy positions select **Problem diagram**; use an image export if the exact artwork of a named or custom symbol matters.',
              'Compile a **Document** directly. Insert a **Snippet** or **Figure** into an existing document and add the required packages to its preamble.',
              'When a package is missing, use the Install command shown in the Export tab. If boards do not fit their columns, reduce board size, reduce the column count, or increase the printable width.'
            ]
          }
        ]
      },
      'missing-work': {
        title: 'Positions, projects or preferences are missing',
        body: [
          {
            bullets: [
              'Check the browser profile and site address you used. For signed-in history, check the account. In History clear filters and inspect **Favorites** and **Archive** before concluding a position is gone.',
              'Open **Projects → Saved projects** in LaTeX Studio to switch back to a saved project, or restore it from a project JSON file. Export projects separately before clearing browser data.',
              'For a history sync conflict, open the affected card’s **Conflict** badge. Keep both positions when both are useful. See [backup and recovery options](/docs/settings).'
            ]
          }
        ]
      }
    }
  }
} as const;
