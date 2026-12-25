# Computer analysis

ChessViewer runs two separate WebAssembly engines in browser Web Workers. The
Standard editor sends orthodox FEN to Stockfish; Fairy Chess Studio sends a
Popeye problem with its stipulation, named walks, conditions and options to Popeye.
Neither engine receives the other editor's notation or rule set. The board
position is not sent to a remote analysis server.

## In the editor

Select the computer icon beside the board to open or close analysis. The switch
in the panel pauses or resumes the engine, and the thin line above it shows
search time or download progress. Engine settings are saved locally.

![Stockfish analysis in the standard editor](../assets/screenshot-analysis.png)

![Popeye solving a fairy problem, with a move preview](../assets/screenshot-fairy-analysis.png)

| Editor             | Engine                  | Result                                                                                             | Settings                                                                             |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Standard           | Stockfish 18 or 19 Lite | White-side evaluation, depth and candidate lines                                                   | Model, search time, hash memory, threads, line count and board move rules            |
| Fairy Chess Studio | Popeye 4.103            | Stipulation and a bounded number of solutions, including optional threats and defensive variations | Search time, memory, solution limit, threat display, variations and board move rules |

Hover over a result move to preview its position. Selecting a move shows it on
the main board. Standard Stockfish moves can be played from the line. Fairy
continuations come from Popeye's own move journal so multi-stage moves and
rebirths use the solver's actual positions. Popeye does not produce a
centipawn evaluation. A time or solution limit can leave more solutions
undiscovered; the UI reports this rather than claiming the list is complete.

## Moves and variations

Below the live candidate lines, both engines share a navigable move tree. It
records the current editor session, including edits made before analysis was
opened. Selecting an engine move plays only the prefix through the clicked ply. Unplayed
future moves are never inserted into the tree. Revisiting an earlier position and choosing another move keeps
the existing continuation as a variation. The starting-position, previous,
next and end controls navigate this same tree: Next follows the first child and
End jumps to the main-line endpoint, matching Lila. Editor undo/redo retains its
separate preferred-branch history. The upper undo/redo buttons are
hidden while analysis is open. Closing and reopening analysis preserves the tree
while the editor remains mounted. After its first opening the engine panel stays
mounted while hidden. Closing it stops computation and retains its results,
enabled/paused preference, threat mode and expanded solution branches. The power
switch also preserves results. Reopening a completed analysis for the same
position and settings reuses it; an interrupted search resumes with its previous
results visible until fresh output arrives. Evaluations are cached by position and search configuration. A different position
never displays the previous position’s output; returning to a known position
restores its cached result. Completed requests are reused. Interrupted requests
retain their coherent stronger PV set until fresh output has enough ranks and
searched nodes to replace it, as in Lila’s `preferLatestEval`.

Results are also saved on the device in IndexedDB (`chessviewer-analysis`), up to
80 positions per engine, so they survive a reload, a closed tab or a browser
crash. A running search is saved every two seconds as an incomplete result;
after a reload it is shown until the restarted search replaces it. Saved entries
are validated before use and corrupt entries are ignored. **Settings → Data Management**
clears them with **Board & display** or **Reset Data**.
Notation uses one numbered row per white/black
move pair, with position edits on separate rows. The area contains no starting
position label, help text, setup badges or selected-move description.

In the editor, legal orthodox moves played in turn use SAN and advance the turn.
Illegal moves and moves by the wrong side are separate
position-edit annotations with the complete piece identity and source/destination
squares; they do not consume a turn or move number. Placements, removals,
replacements and direct position changes also have explicit descriptions. Fairy
engine moves retain Popeye's native notation and positions. Selecting a fairy
history node also restores its preceding native move context.

The context menu’s **New variation line** returns to the position before the chosen move and
immediately shows an empty line beneath it, ready for the alternative. The first move played there
becomes a real variation and later moves continue inside it; the main line is untouched and the
empty line can be cancelled. Alternatives interrupt after the main move at their fork and use wrapped inline
notation. They do not recursively subdivide the main move columns. Right-click a move or use Shift+F10 to open its actions below the move and add a variation, promote a
branch, annotate a move (`!`, `?`, `!!`, `??`, `!?`, `?!`), or remove an annotation.
Deletion commands explicitly distinguish the move and its descendants, moves
after it, and moves before it. Deleting earlier moves makes the selected position
the new starting position, preserving its FEN metadata and continuations.
The menu lists every action and annotation vertically. Its **Restore last edit** command reverses the most recent tree edit until another board move
or engine continuation is recorded.

Live engine output remains above the tree. Only chosen continuations enter the
tree; intermediate search updates do not create hundreds of unwanted branches.
The live output reserves the configured number of row slots before results
arrive and retains that height during position changes, pausing and loading.
Stockfish slots follow their MultiPV rank, including when ranks arrive out of
order. Evaluation scores use a separate fixed-width column so a changing score
does not move the notation sideways. Additional solver variations and notices
scroll within the same bounded results area instead of moving the history below. Each Stockfish row has a functional wrap toggle; its open state survives panel closure.
The tree is saved per editor in local storage, so it survives a reload. It does
not replace FEN history.

The download icon in the panel header saves the analysis to your computer. Stockfish
writes `chessviewer-analysis.pgn` with the moves, nested variations, annotations as
NAGs, position edits as comments and the engine's score and lines for the current
position only. Popeye writes `chessviewer-analysis.txt` with the position, stipulation
and its complete output, because fairy moves cannot be represented in standard PGN.

## Popeye limits

Popeye always receives the English input that Fairy Chess Studio generates from
the board and the Problem tab; German and French problems are translated to
English when they are loaded (see [Fairy Chess](FAIRY_CHESS.md#popeye-files)).
Problems with twins are solved twin by twin; the first solution of each twin is
labelled with Popeye's twin line, for example `b) wQd1-->c1`. The worker records every printed move with its
native position for previews. A run stops with an error after 4,096 recorded
positions or 512 KB of solver output; narrow the stipulation or the solution
limit and run it again.

## Delivery and resources

The engines download only when needed and then use the browser cache. The
Stockfish worker reports byte progress while it loads; a slow transfer extends
its load timeout when bytes continue to arrive. Versioned Stockfish files use
long-lived immutable caching. Popeye's `py.wasm` filename is stable, so its
files are revalidated on every load.

`src/lib/engines/stockfish/` owns UCI messages, models and settings;
`src/lib/engines/popeye/` owns the solver client and saved settings; problem input
and solution parsing come from `problemist/popeye`. `problemist/rules` handles standard board interactions without pretending
that a fairy glyph defines a movement rule. The workers and binaries live in
`public/wasm/<engine>/`; board and analysis styling lives in SCSS modules.

`engines/core/device.ts` reads `navigator.hardwareConcurrency` and
`navigator.deviceMemory` (4 GB and 2 cores when the browser hides them).

| Setting | Default                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------ |
| Threads | `min(cores, 8) − 1`, at least 1; the multi-threaded Stockfish build needs cross-origin isolation |
| Hash    | Largest of 16 / 32 / 64 / 128 / 256 MB that is `≤ min(16 MB × cores, memory ÷ 16)`               |

Saved choices override the defaults. If the page is not cross-origin isolated,
Stockfish uses its single-threaded build.

## Licenses and matching source

- Stockfish.js 18.0.8 and 19.0.1: [notice](../../public/licenses/stockfish/NOTICE.txt)
  with SHA-256 hashes of the served files,
  [GPL-3.0 text](../../public/licenses/stockfish/Copying.txt), and the
  [18.0.8](https://github.com/nmrugg/stockfish.js/tree/v18.0.8) and
  [19.0.1](https://github.com/nmrugg/stockfish.js/tree/v19.0.1) source tags.
  The embedded lite networks are CC0.
  All eight served JS/WASM files match those npm releases byte for byte.
- Popeye 4.103: [upstream distribution terms and build notice](../../public/licenses/popeye/NOTICE.txt),
  [complete source archive](../../public/licenses/popeye/popeye-4.103-source.tar.gz)
  at commit `8bf65b054482cae04fc36e07c6b880fb4f93c673`, and ChessViewer's
  [patches and build recipe](../../public/licenses/popeye/popeye-4.103-build-inputs.tar.gz).
  Popeye retains its own
  terms rather than being relicensed under the application's AGPL.
- Emscripten: [runtime license](../../public/licenses/popeye/EMSCRIPTEN-LICENSE.txt).

The [third-party notices](../../public/licenses/README.md) list the other
bundled art, font and icon licenses. Popeye's terms require distribution in its
entirety, so its complete source and ChessViewer's build inputs are served under
`public/licenses/popeye/`. The `native/` build workspace stays local.

## Analysis presentation

Both editor variants use SCSS modules for the analysis layout. The compact
header, candidate rows, 13%/43.5%/43.5% notation columns and compact controls
follow Lichess's analysis board; surfaces and the gold accent are ChessViewer's
own. Navigation sits at the bottom of the panel. Standard SAN uses Lichess's
figurine notation font, which shows K, Q, R, B and N as piece figures; Popeye
notation uses the app UI font because its letters mean different walks (`S` is
the knight, `N` the Nightrider). The font is embedded in the analysis stylesheet from `src/assets/fonts/notation.woff2` with `font-display: block`, so a restored panel never paints plain letters first; its FontForge source and provenance notice are in `public/licenses/notation/`.
Engine-specific text, scores and search states always reflect the real engine;
no cloud or opening-book state is fabricated to imitate reference content.

## Behavioral ownership and upstream reference

The existing ChessViewer board sizes, command bar, theme and SCSS design are
unchanged by the behavioral refactor. Functional modules live in:

- `src/modules/analysis/tree/`: model, edits, prefix play, navigation, note descriptions and
  the column/inline tree view.
- `src/modules/analysis/session/`: a position-scoped session controller, engine transport
  adapters and the lifecycle hook shared by Stockfish and Popeye.
- `src/modules/analysis/preview/`: candidate-line tokens, prefix reconstruction, live hover
  and the real SVG mini-board.

The Lila `master` sources this behaviour follows are `ui/analyse/src/ctrl.ts`
(`playUciList`, `onNewCeval`, `cevalEnabled`), `navigate.ts`,
`treeView/columnView.ts`, `treeView/inlineView.ts`, `ui/lib/src/tree/tree.ts`
(`addNode`, `promoteAt`) and `ui/lib/src/ceval/ctrl.ts`
(`preferLatestEval`, `isFinished`). Its Scala `app/controllers/UserAnalysis.scala`
initializes the decoded FEN and root data, while `Analyse.scala` serves replay
data. Here that initialization is local; no unsupported server, account, cloud,
or multiplayer functionality is imitated. Orthodox editor actions and Popeye’s
verified native moves feed the same tree/session boundaries.
