# Export Pipeline

Technical reference for the ChessViewer export system. Use the [diagram export studio](https://chessvision.org/export) for a single position or [batch FEN export](https://chessvision.org/advanced-fen) to package several positions in one ZIP.

---

## Table of Contents

- [Overview](#overview)
- [Quality Presets](#quality-presets)
- [Export Formats](#export-formats)
- [Pipeline Architecture](#pipeline-architecture)
- [Resolution Calculation](#resolution-calculation)
- [Canvas Rendering](#canvas-rendering)
- [SVG Piece Embedding](#svg-piece-embedding)
- [Batch Export](#batch-export)
- [Browser Limits](#browser-limits)
- [File Reference](#file-reference)

---

## Overview

The export system converts a chess board configuration into a high-resolution image with precise control over physical size and pixel density.

- Physical board size in centimetres (4, 6, 8 cm, or any custom value from 4 to 8) — sets the printed size
- 4 quality presets from 300 DPI to 1200 DPI
- Formats: PNG, JPEG, SVG — several can be selected for one download
- Fairy positions include a composition legend, conditions and metadata
- DPI metadata embedded in PNG (`pHYs` chunk) and JPEG (JFIF density fields)
- SVG piece artwork embedded as vector shapes — fully self-contained output
- Export can be paused, resumed, or cancelled mid-way
- Files are saved separately, as one ZIP, or into a named folder (File System Access API in Chrome and Edge; a ZIP elsewhere)
- Batch export: multiple FEN positions → individual files in a ZIP

---

## Quality Presets

Board pixel dimensions follow this formula:

```
boardPixels = round((boardSizeCm / 2.54) × 300 × multiplier)
effectiveDPI = 300 × multiplier
```

| Preset | DPI   | 4 cm             | 6 cm             | 8 cm             |
| ------ | ----- | ---------------- | ---------------- | ---------------- |
| 1×     | 300   | 472 × 472 px     | 709 × 709 px     | 945 × 945 px     |
| 2×     | 600   | 945 × 945 px     | 1,417 × 1,417 px | 1,890 × 1,890 px |
| 3×     | 900   | 1,417 × 1,417 px | 2,126 × 2,126 px | 2,835 × 2,835 px |
| 4×     | 1,200 | 1,890 × 1,890 px | 2,835 × 2,835 px | 3,780 × 3,780 px |

The values above are board-only dimensions. When coordinate borders are enabled, a border strip sized by `getCoordinateParams()` from `problemist` is added along the left and bottom edges. A thin frame, when enabled, is `max(2, round(boardPixels × 0.003))` px.

All four presets at 8 cm or below stay within every [browser limit](#browser-limits). On iPhone and iPad, a 4× export of an 8 cm board with a long problem caption can exceed the total area and is then scaled down.

---

## Export Formats

### PNG

- Lossless compression
- Transparent background supported
- DPI embedded via the `pHYs` chunk (`changeDPI` from `problemist`)
- Best for print diagrams and archival

### JPEG

- Lossy compression (quality: 0.92) — roughly 50–70% smaller than PNG
- No transparency — white background applied before encoding
- DPI embedded via JFIF density fields
- Best for web sharing and email

### SVG

- Resolution-independent vector output
- Piece artwork embedded as vector shapes, reused with `<use>` (self-contained file with no external image dependencies)
- Coordinate labels as `<text>` elements
- Fairy diagrams also embed the source notation (FFEN or Popeye)
- File size scales with board complexity, not pixel dimensions

---

## Pipeline Architecture

### Raster (PNG/JPEG)

```
User triggers export
  → validateExportConfig()        # checks FEN, colours, piece images, board size
  → resetExportState()            # clears cancel/pause flags
  → createRasterBlob()            # main-thread HTMLCanvasElement via createUltraQualityCanvas()
  → canvas.width = 0              # mandatory Safari GPU memory release
  → changeDPI()                   # injects DPI metadata into the blob
  → saveBlob() / zipFiles() / writeFolder()   # separate files, ZIP or folder
```

**Canvas path**: `createRasterBlob` draws to a main-thread `HTMLCanvasElement` via `createUltraQualityCanvas()`. An earlier Web Worker path was removed; [ADR-011](../architecture/DECISIONS.md#adr-011-web-workers-for-large-exports) records why.

### SVG

```
User triggers SVG export
  → generateBoardSVG()            # builds SVG string
      └─ fetchPieceSvgText()          # local or data-URL SVG source, cached by URL
      └─ buildPieceVector()           # validates viewBox and retains vector paths
  → Blob
  → saveBlob() / zipFiles() / writeFolder()   # same packaging as raster files
```

---

## Resolution Calculation

`calculateRenderSurfaceSize()` in `imageOptimizer.ts` computes the board surface:

```ts
boardPixels = round((boardSizeCm / 2.54) * 300 * exportQuality);
borderSize = showCoords ? getCoordinateParams(boardPixels).borderSize : 0;
outline = boardOutlineWidth(boardPixels);
framePadding = showThinFrame ? 2 * max(2, round(boardPixels * 0.003)) : 0;
canvasSize = round(borderSize + boardPixels + outline * 2 + framePadding);
effectiveDPI = 300 * exportQuality * scaleFactor;
```

`calculatePositionSurfaceSize()` in `src/lib/popeye/compositionCaption.ts` adds the height of the printed problem caption. If the result exceeds `getMaxCanvasSize()` on either side or `getMaxCanvasArea()` in total, every dimension and the DPI are scaled down by the same ratio, so the printed size stays correct.

---

## Canvas Rendering

`createUltraQualityCanvas()` in `canvasRenderer.ts`:

1. Validates board size, colours, FEN, and piece images
2. Waits for all piece images to finish loading (`img.complete`)
3. Creates an off-screen `HTMLCanvasElement` sized to `canvasWidth × canvasHeight`
4. Draws the 64 squares, with hatching when it is on
5. Draws pieces with `ctx.drawImage`
6. Draws coordinate labels with `ctx.fillText` if enabled
7. Yields to the main thread between row groups via `setTimeout(resolve, 0)`

After the blob is captured:

```ts
canvas.width = 0;
canvas.height = 0;
```

This is mandatory. Safari does not release canvas GPU backing memory on reference drop — skipping these two lines causes progressive memory growth and eventual tab crash on repeated exports.

---

## SVG Piece Embedding

`fetchPieceSvgText()` in `pieceSvg.ts` reads local SVG artwork or an SVG data
URL. The parsed source retains its vector paths and viewBox; `svgExporter.ts`
defines each distinct piece once as a `<g>` and places it with `<use transform>`.
Ids and class names are prefixed per piece, so two pieces never share a rule.
The output does not substitute a PNG when vector artwork cannot be read. It
returns an error for that piece, so an SVG request never silently becomes a
raster export. Temporary server failures are retried; a missing source is not.

Exported files also have to open outside browsers, so the markup avoids features
that desktop viewers get wrong:

| Avoided                         | Reason                                | Used instead                   |
| ------------------------------- | ------------------------------------- | ------------------------------ |
| Nested `<svg>`, `<symbol>`      | missing in Qt, shifted in LibreOffice | `<g>` with a scaling transform |
| `<image>` with an SVG inside    | not a vector; many editors skip it    | inlined paths                  |
| `<clipPath>` for neutral pieces | ignored by Qt                         | `<mask>`                       |
| `<pattern>` for hatching        | missing in Qt 5, black in LibreOffice | one path per dark square       |
| `<defs>` inside a reused shape  | drawn by LibreOffice                  | moved to the document `<defs>` |
| `paint-order` on the caption    | ignored by Qt and LibreOffice         | outline and text drawn apart   |

The halo behind pieces on hatched squares is a filter in its own layer: a viewer
without that filter still shows the piece. Qt 5 supports neither clipping nor
masks, so neutral pieces are black there.

SVG text is cached by source URL within a bounded memory budget. Concurrent
requests for the same piece share one promise.

---

## Batch Export

`AdvancedFENInputPage` iterates up to 10 FEN strings through the single-export pipeline:

1. Each position is exported in every selected format (PNG, JPEG, SVG)
2. `useAdvancedFEN.ts` packs the files with `zipFiles()` (fflate); PNG and JPEG are stored without recompression, SVG is deflated
3. The ZIP is downloaded via `saveBlob()` as `chess_batch_export.zip`; a file that fails is left out and named in a message

The batch preview can also hand every valid position to LaTeX Studio.

Progress is reported per-file and globally across the batch.

---

## Browser Limits

| Browser                               | Max canvas dimension | Notes                                          |
| ------------------------------------- | -------------------- | ---------------------------------------------- |
| Safari (desktop and iOS)              | 16,384 px            | GPU memory release requires `canvas.width = 0` |
| Other browsers on high-density phones | 8,192 px             | Viewport ≤ 768 px and `devicePixelRatio` ≥ 2   |
| Chrome, Edge, Firefox (otherwise)     | 32,767 px            | —                                              |

Every browser on iPhone and iPad also has a total-area limit of 4,090 × 4,090 = 16,728,100 px, applied by `getMaxCanvasArea()`. An iPad that identifies itself as a Mac is recognised by its touch points.

`getMaxCanvasSize()` detects Safari via the user agent and phones by viewport width and pixel ratio. The 4× preset at 8 cm produces a 3,780 px board — below the per-side limits.

---

## File Reference

| File                                  | Role                                                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `canvasExporter.ts`                   | Public API: `downloadPNG`, `downloadJPEG`, `copyToClipboard`                              |
| `exportRaster.ts`                     | `createRasterBlob()` — main-thread canvas rasterisation                                   |
| `canvasRenderer.ts`                   | `createUltraQualityCanvas()` — main-thread draw                                           |
| `exportState.ts`                      | `cancelExport`, `pauseExport`, `resumeExport`, `validateExportConfig`, `getExportInfo`    |
| `imageOptimizer.ts`                   | `calculateRenderSurfaceSize`, `getMaxCanvasSize`, `getMaxCanvasArea`, `estimateFileSizes` |
| `compositionCaption.ts`               | `calculatePositionSurfaceSize` — board plus printed caption, scaled to browser limits     |
| `svgExporter.ts`                      | `generateBoardSVG`, `downloadSVG`                                                         |
| `pieceUtils.ts`, `pieceSvg.ts`        | Piece-image loading, SVG source cache and vector extraction                               |
| `saveBlob.ts`                         | File download via `<a download>`                                                          |
| `zipFiles.ts`                         | ZIP packing with fflate                                                                   |
| `saveToFolder.ts`                     | `chooseFolderLocation`, `writeFolder` — File System Access API folder export              |
| `exportJobs.ts`                       | Runs one job per format, collects failures, default file and folder names                 |
| `useAdvancedFEN.ts`, `batchExport.ts` | Batch export and ZIP packing (fflate)                                                     |
| `problemist` `changeDPI`              | pHYs (PNG) and JFIF (JPEG) DPI metadata                                                   |

---

_Last updated: December 2026_
