# ChessViewer — roadmap

What ChessViewer can do today and what is planned. Changes are listed by month
in [CHANGELOG.md](CHANGELOG.md). Priority and progress are on the
[project board](https://github.com/orgs/chessviewer-org/projects/1).

## Available now

- Standard and Fairy Chess diagram editors with FEN input, board editing,
  position transforms, optional rule checking, piece palettes, keyboard
  controls and board styling.
- Popeye `.inp` and Olive `.olv` files in the Fairy Chess Studio.
- Local computer analysis: Stockfish 18/19 Lite for standard positions and
  Popeye 4.103 for fairy compositions. Both run in browser Web Workers; their
  notation and rules stay separate. See [engine documentation](docs/reference/ENGINES.md).
- PNG, JPEG and vector SVG export, four 300–1200 DPI raster quality presets,
  physical board sizing, batch ZIP export and LaTeX Studio.
- 20 self-hosted piece sets with attribution, including generated fairy
  variants. Some artwork licenses restrict commercial use; see
  [piece-set attribution](public/piece/ATTRIBUTION.md).
- Board arrows and square marks, on screen and in exported images.
- History with notes, tags and search, and optional account sync.
- Position search through Lichess, ChessDB, PDB and YACPDB.
- Interface in seven languages.

## Planned

| Feature                                                      | Issue                                                              | Milestone       |
| ------------------------------------------------------------ | ------------------------------------------------------------------ | --------------- |
| Composing assistant: small changes that make a problem sound | [#334](https://github.com/chessviewer-org/chess-viewer/issues/334) | Composer tools  |
| PGN export for positions, with editable headers              | [#164](https://github.com/chessviewer-org/chess-viewer/issues/164) | PGN and sharing |
| PGN import in the board editors                              | [#335](https://github.com/chessviewer-org/chess-viewer/issues/335) | PGN and sharing |
| Embed a position on another website                          | [#166](https://github.com/chessviewer-org/chess-viewer/issues/166) | PGN and sharing |

## Under discussion

The scope of these ideas is still open. Comments with real examples help.

- Database search for fairy problems: [#336](https://github.com/chessviewer-org/chess-viewer/issues/336)
- Boards other than 8×8: [#337](https://github.com/chessviewer-org/chess-viewer/issues/337)
- Recognising common composition themes: [#338](https://github.com/chessviewer-org/chess-viewer/issues/338)

## Current limits

- Popeye search limits can produce partial solution lists; the analysis panel
  reports this explicitly. Fairy piece movement is determined by Popeye's named
  walks and conditions, not by rotating an arbitrary diagram symbol.
- The browser's canvas size and memory limit affect very large raster exports.
  SVG export uses actual vector piece artwork and does not have a DPI setting.
- Browser tests and accessibility checks continue to grow alongside the product.
