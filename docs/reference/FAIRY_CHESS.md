# Fairy chess diagrams and Fairy FEN

[Fairy Chess Studio](https://chessvision.org/fairy-chess) builds fairy chess composition diagrams and
solves them with Popeye 4.103 in the browser. You can place pieces freely in the
editor and solve compositions from the computer analysis panel.

## Sources and meaning

The implementation follows Joost de Heer's [Fairy FEN specification](https://www.janko.at/Retros/d.htm).
This is a composition diagram notation, not a universal engine format for every
chess variant. Fairy-Stockfish's extended FEN is a different convention; its
arbitrary piece letters do not describe the neutral/rotated diagram symbols used
here.

A rotated glyph is a diagram symbol. Its rotation does not, by itself, specify a
move rule. The [Unicode fairy-symbol proposal](https://www.unicode.org/L2/L2017/17034r3-n4784r-fairy-chess.pdf)
explains that most symbol assignments depend on the composition. In particular,
an upside-down queen conventionally represents a Grasshopper, and an upside-down
knight a Nightrider. Custom meanings belong in the problem's stipulation or legend.
We consequently name arbitrary rotated pieces by their symbol and angle, rather
than inventing a piece name or move rule for every rotation.

The [WFCC's published definitions](https://www.wfcc.ch/wp-content/uploads/WCCC-2021-bulletin-v1.1.pdf)
distinguish:

- Grasshopper: hops along a queen line over a hurdle and lands immediately beyond.
- Nightrider: repeats knight steps along one straight direction.
- Neutral unit: either side can move or capture it. Neutral is a property of a
  piece, not a third player or a white piece painted in two colours.

The [BCPS beginner guide](https://www.theproblemist.org/beginner.pl?type=b_fy) and
[Julia's Fairies glossary](https://juliasfairies.com/fairy-terms/jf-fairy-terms/)
provide the piece and condition definitions. The image generator combines the
white and black artwork for neutral symbols, and rotates the whole neutral glyph.

## Studio layout

`/` is the orthodox editor, `/fairy-chess` is Fairy Chess Studio and `/latex` is
the independent LaTeX Studio. Fairy Chess Studio has a header with **Import** and
**Save** and two tabs, **Diagram** and **Problem**. The selected tab is remembered on the device.

### Diagram

The **Diagram** tab reuses the standard editor: FEN field, board, command bar,
board options and computer analysis. It adds a piece panel beside the board.

![Fairy chess symbols palette](../assets/screenshot-fairy-chess.png)

The piece panel has two tabs:

- **Symbols** — the six orthodox shapes in white, black and neutral, a rotation
  stepper (0°, 90°, 180°, 270°) and six diagram markers. The marker colour
  selector appears beside the page controls on the marker page. Drag a symbol
  onto the board or select it and click a square.
- **Named pieces** — the Popeye catalogue as letter discs, paged in two rows with
  dots, arrows and swipe. A White / Black / Neutral switch sets the colour; the
  family filter narrows the list to leapers, riders, hoppers, lions and Chinese
  pieces, locusts, bouncers, spirals and roses, marine pieces and others; the
  search field matches names and codes; **Attributes** toggles Popeye attributes
  such as Royal or Chameleon, and named pieces placed while one is on carry it.
  Selecting a piece never changes the pieces already on the board.

![Named pieces tab](../assets/screenshot-fairy-named-pieces.png)

### Problem

The **Problem** tab edits the composition. The board changes only when you press
**Apply to board**; **Discard** returns to the problem on the board, and the
footer says whether the two agree. The tab has two cards.

**Problem** — the goal, fairy conditions and solving options:

- **Stipulation**: free text, a preset (`#2`, `#3`, `h#2`, `h#3`, `s#2`,
  `hs#2`, `r#2`, `ser-h#5`, `=2`, `h=2`) or, with **Structured**, a Popeye
  `SStipulation` expression. The list also offers one example for each of
  Popeye's 23 official goals, including target, capture, circuit, exchange,
  castling, proof game and A-to-B.
- **Conditions**: the search field covers all 242 Popeye conditions and shows
  their parameter syntax. Each added condition is a chip: select it to edit its
  parameters, or remove it. The code button beside the field edits the list as
  plain Popeye text, for example `Madrasi RexInclusive Circe Mirror`,
  `Imitator d4` or `PromOnly Q R`.
- **Options**: solving options such as `SetPlay`, `Try`, `Defence 1` or
  `WhiteToPlay`, searchable across all 38 Popeye options and edited the same
  way. The engine panel adds its own solution limit, variation and threat
  settings when it solves.

**Publication** — author, title, source, remark and twins. Write one twin per
line; the buttons below insert a template for `ZeroPosition` and for each of the
13 official twinnings.

Under the board the legend stays short: credits, stipulation, piece count such
as `(5+3+1)` and conditions, with fairy pieces and twins behind a toggle. The
same details print below exported diagrams unless you turn off **Print the
problem details below the diagram** in Export Settings.

Condition and option names follow Popeye's abbreviation rule: a case-insensitive
prefix is accepted when it matches exactly one name, and an exact name always
wins. `madr` therefore means Madrasi, while `Circ` is rejected as ambiguous.
The first word of each line must be a condition (or option); later words are its
parameters or further conditions. Popeye itself validates every parameter and
combination, and an engine error is shown rather than a fabricated solution.

![Problem tab](../assets/screenshot-fairy-popeye.png)

## Catalogue

The catalogue contains 162 walks, including the six orthodox walks, grouped into
ChessViewer's own browsing families (these are not a Popeye classification), and the 20
piece attributes from the official English
[Popeye manual](https://github.com/thomas-maeder/popeye/blob/develop/py-engl.txt)
and [piece-name table](https://github.com/thomas-maeder/popeye/blob/develop/piecenam.txt).
Conditions, options, colours, commands and condition variants come from the same
Popeye 4.103 source tables in Popeye's lookup order; `tests/popeye/`
compares every table with the published source archive.

## Computer analysis

The computer icon on the Diagram tab opens Popeye 4.103 in the side panel. Its stipulation display
shows the problem's goal, while the solution rows show actual variations. The
settings control time, memory, maximum solutions, threats and defensive
variations. Hover over a move for a position preview; select it to inspect the
position on the main board. Search limits can leave more solutions undiscovered.

![Popeye solving a helpmate in two with a grasshopper promotion](../assets/screenshot-fairy-analysis.png)

Popeye is distinct from Stockfish on the Standard page: it reads Popeye problem
notation and fairy movement rules, and it does not produce a centipawn score.
See [computer analysis](ENGINES.md) for worker delivery and license/source links.

Named pieces preserve their identity independently of artwork. Conventional
Popeye diagram glyphs are used where available. Walks without an assigned glyph
use their letter code, with color and a printed legend. Two walks sharing a glyph
remain different pieces in storage, history, undo and export.

## Supported notation

The current board is 8 × 8. The symbol palette supports the six orthodox glyph
families in white, black and neutral, with 0°, 90°, 180° and 270° clockwise
rotations (72 symbols). Named walks are available separately in the catalogue.
The marker palette includes [FFEN's four marks](https://www.janko.at/Retros/d.htm#Fairy_FEN)
and [FEN Tool's two extensions](https://github.com/MuTsunTsai/fen-tool#notation).
The six forms are circle (`C`), cross (`X`), square (`S`), triangle (`T`),
asterisk (`A`), and dame (`D`, a double-ringed disc). Use uppercase for white,
lowercase for black, or a `-` prefix for neutral. Triangle and asterisk retain
quarter-turn prefixes. Symmetric marks are stored upright. Text labels,
intermediate knight angles and other board sizes remain unsupported.

| Meaning                         | FFEN             | Internal image key |
| ------------------------------- | ---------------- | ------------------ |
| White bishop                    | `B`              | `wB`               |
| Black bishop                    | `b`              | `bB`               |
| Neutral bishop                  | `-B` or `-b`     | `nB`               |
| White bishop, 90° clockwise     | `*1B`            | `wB90`             |
| Black queen, 270° clockwise     | `*3q`            | `bQ270`            |
| Neutral rook, 180°              | `-*2r` or `-*2R` | `nR180`            |
| Neutral asterisk, 90° clockwise | `-*1A`           | `nA90`             |
| Black dame                      | `d`              | `bD`               |

Neutral letter case is insignificant; output uses uppercase neutral glyphs.
Ordinary FEN letters retain their original meaning. In FFEN, `N` is the ordinary
knight glyph; the problemist abbreviation N for Nightrider is not substituted
into the FEN placement. Its conventional inverted-knight symbol is `*2N`.

Placement-only input is accepted for diagrams. Full positions retain the usual
five metadata fields, which are validated. Canonical editor output includes all
six fields. FFEN records symbol placement; it does not encode fairy conditions,
royalty, a solver's piece declarations or the complete rules of a variant.
Markers are drawn in diagram exports and are excluded from piece counts.
They carry no movement rules. The editor keeps them in diagram comments when
saving a Popeye file, and computer analysis rejects positions containing
visual-only markers rather than solving a different position.

Standard FEN keeps the dependency's existing length guard. FFEN input has a
separate bounded limit allowing three prefix characters per square. Shared
validation and parsing cover the editor, previews, history, favourites, batch,
sharing and raster/SVG exports. Plain FEN is never produced by discarding fairy
information.

## Popeye files

Named walks, attributes and problem declarations use English Popeye notation,
not invented FEN letters. In Popeye `S` is the ordinary knight and `N` is the
Nightrider. In orthodox FEN and FFEN `N` retains its ordinary-knight meaning.

```text
BeginProblem
Stipulation h#2
Condition Circe
Pieces White Ke1 Ge4
Pieces Black Ke8 Ne5
Pieces Neutral PAa4
EndProblem
```

The diagram editor reads one problem in English, German or French. It accepts
every Popeye command:
`Pieces` colour groups, `Forsyth` placement, `Stipulation`, `SStipulation`,
`Condition`, `Option`, `Author`, `Origin`, `Title`, `Award`, `Remark`,
`Protocol`, `LaTeX`, `LaTeXPieces`, `InitialGameArray` and `Twin`. Commands,
colours and attributes may be abbreviated as Popeye allows (`Begi`, `Stip`,
`Piec Whit`). Forsyth supports optional rank separators, colour overrides and
two-character walk codes. Twin declarations are kept as text with the problem.
Overlapping or underworld units, other board dimensions and arbitrary hunter
definitions are rejected.

German (`AnfangProblem`) and French (`DebutProbleme`) problems are translated
to English before they are parsed, so the board, the Problem tab and the solver
work on one model. The document remembers its language: edits on the board or
in the Problem tab and **Save** write it back in German or French, while
the solver always receives the English form. The translation uses Popeye 4.103's own index-aligned
language tables from `output/plaintext/language_dependant.c` (commands, colours,
attributes, walks, conditions, extra conditions, options, condition variants
and twinnings) and Popeye's
abbreviation rule in the native language. The translator is `translatePopeye` from
`problemist/popeye`:

| Native input                                   | English                                      |
| ---------------------------------------------- | -------------------------------------------- |
| `Steine Weiss Kd1 Dd4 Schwarz Kd8 Neutral Le5` | `Pieces White Kd1 Qd4 Black Kd8 Neutral Be5` |
| `Bedingung Madrasi Circe Spiegel`              | `Condition Madrasi Circe Mirror`             |
| `Bedingung UWnur D T`                          | `Condition PromOnly Q R`                     |
| `Zwilling versetze d4 d5`                      | `Twin move d4 d5`                            |
| `pieces blanc Rh1 Dd1 Ca3 noir Ra8`            | `Pieces White Kh1 Qd1 Sa3 Black Ka8`         |

Walk codes in condition and option parameters are translated only where the
English grammar expects a walk (for example `PromOnly`, Circe types and
`KeepMatingPiece`). A variant word is translated only when every table that
knows it gives the same English word. A word that matches no native table is
kept unchanged, so Popeye reports it instead of the editor guessing. Stipulations
and free text (author, source, title, remarks) are not translated. Command
abbreviations are written out in full when a document is saved.

### Collections

**Import** of a file with several problems — separated by `NextProblem`
(`WeiteresProblem`, `asuivre`) or written as consecutive `BeginProblem` …
`EndProblem` blocks — opens a collection bar above the tabs. It shows the file
name, a list of the problems with number, author, title and stipulation,
previous and next buttons and the position in the collection. The first problem
that can be shown opens on the board; choosing another replaces the board.
**Close** hides the bar, and importing a single problem replaces the collection.
The collection lives only in the open page and is not saved.

A problem that cannot be read, for example one with an unknown piece, stays in the list as "Cannot be shown" and selecting it explains why.
Pasting several problems into the FEN field is rejected with a pointer to
**Import**.

### Olive files

`.olv` files of the [Olive](https://github.com/dturevski/olive-gui) problem
editor are YAML streams with one document per problem. `src/lib/yaml` is a small
reader and writer for the YAML that such files use: block and flow collections,
quoted, plain and block scalars, comments, anchors and text tags. Any other tag,
nesting deeper than 32 levels or malformed text is an error with a line number,
and nothing in a file is ever executed. Each document is read separately, so one
damaged problem stays in the collection as "Cannot be shown" and the others open.

`src/lib/olive` converts between an entry and the Popeye document that the
studio works on:

| Olive field                | Problem                                                    |
| -------------------------- | ---------------------------------------------------------- |
| `algebraic`                | Pieces with their attributes                               |
| `stipulation`              | Stipulation                                                |
| `options`                  | Popeye options and conditions, separated by Popeye's names |
| `twins`                    | Twins; `a` is the zero position                            |
| `authors`                  | One author each                                            |
| `source`, `award`          | Origin and award text                                      |
| `comments`                 | Remarks; `Title: …` is the title                           |
| `non-standard-stipulation` | Remark                                                     |

The older layout with `source-id`, `date` and `distinction` is read too. Saving
an imported entry keeps every field that was not edited. The solution, keywords
and other fields without an editor are kept only while the pieces, stipulation,
options and twins are unchanged, because they describe that exact problem. The
opened entry is stored on the device, so this also works after a reload.

What Olive has no field for is written as a comment that ChessViewer reads back:

| Comment                             | Meaning                                               |
| ----------------------------------- | ----------------------------------------------------- |
| `ChessViewerSymbols d1=wQ90`        | Turned and unnamed symbols                            |
| `ChessViewerMarks e4=yellow`        | Highlighted squares, and arrows such as `a1h8=green`  |
| `ChessViewerStipulation structured` | A structured stipulation that starts without its side |

Popeye files carry the first two as `Remark` lines. The batch export list and the
LaTeX Studio import `.olv` files too.

### Total invisible pieces

Popeye counts total invisible pieces but they have no square. `Pieces …
TotalInvisible 2`, or the Olive option `TotalInvisible 2`, becomes the remark
`TotalInvisible 2`, which captions show and **Total invisible pieces** in the
**Problem** tab edits. The solver and saved files receive Popeye's own syntax
after the other pieces, where Popeye expects it (`src/lib/popeye/invisible.ts`).

### Twins

Twins are kept with the problem and sent to Popeye. In the analysis panel the
first solution of each twin carries Popeye's twin label, such as `a)` or
`b) wQd1-->c1`.

**Import** accepts `.inp`, `.olv`, `.txt` and `.fen` files up to 1 MB; **Save**
downloads the applied problem as Popeye `.inp` or Olive `.olv`. Diagram compositions have a 32,768-character
bound. Popeye shares use a URL fragment to avoid sending the whole document in
the HTTP request path.

Two valid `Remark` comments preserve editor-only information when needed:
`ChessViewerFEN` retains the ordinary five FEN metadata fields, and
`ChessViewerSymbols` retains unnamed rotated glyphs mixed with named walks.
These comments are ChessViewer conventions, not a universal extension to FEN;
Popeye reads them as remarks. Arbitrary symbol rotations do not assert a walk.

PNG/JPEG/SVG exports include a composition legend, conditions and metadata.
SVG also embeds the source notation. LaTeX uses documented `\pieces` and
`\fieldtext` commands; unassigned glyphs use explicit color-prefixed walk codes.

## Integration

- Standard assets: `/piece/<set>/<piece>.svg`.
- Generated fairy assets: `/fairypiece/<set>/<piece>.svg`.
- `pnpm pieces:fairy` regenerates the fairy directory from the twelve originals.
- Orthodox database searches are disabled for fairy positions; FFEN is never sent
  to a service expecting ordinary FEN.
- LaTeX Studio uses `diagram` for fairy positions. Its documented `\pieces` syntax
  supports neutral units and R/U/L rotations. The other package choices are
  unavailable while the project contains fairy symbols. Counts include neutral
  pieces separately.

Regression tests: `tests/board/`, `tests/popeye/` and `tests/export/`.
