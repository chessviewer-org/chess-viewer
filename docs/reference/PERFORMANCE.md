# Performance

How fast ChessViewer is today, which limits it must stay within, and how the code keeps it there. Update the numbers when a change moves them.

**Measured:** 28 December 2026, production build.

---

## Budgets

| Budget              |       Limit | Largest page today           | Enforced by               |
| ------------------- | ----------: | ---------------------------- | ------------------------- |
| JavaScript per page | 145 KB gzip | Fairy Chess Studio, 135.8 KB | `scripts/check-bundle.ts` |
| CSS per page        |  30 KB gzip | Fairy Chess Studio, 28.7 KB  | `scripts/check-bundle.ts` |
| Runtime packages    |           2 | `preact`, `problemist`       | Review                    |

The bundle check runs at the end of `pnpm build`, so a page over its limit fails CI. Load new code on demand instead of raising a limit.

---

## Page Speed

Median of five cold loads in Chromium against a local server with gzip.

| Page               | Mobile LCP | Mobile blocking time | Desktop LCP | Layout shift | Transferred |
| ------------------ | ---------: | -------------------: | ----------: | -----------: | ----------: |
| Home               |      0.9 s |                96 ms |      0.25 s |            0 |      228 KB |
| Fairy Chess Studio |      1.0 s |               148 ms |      0.31 s |            0 |      255 KB |
| LaTeX Studio       |      0.7 s |                 0 ms |      0.26 s |            0 |      250 KB |
| Export             |      1.0 s |                99 ms |      0.31 s |        0.008 |      256 KB |
| Docs               |      0.7 s |                13 ms |      0.22 s |            0 |      146 KB |

- **Mobile:** 412 × 823 viewport, 1.6 Mbit/s, 150 ms latency, CPU slowed 4 times
- **Desktop:** 1350 × 940 viewport, 10 Mbit/s, 40 ms latency
- **LCP** is the time until the largest element is painted. **Blocking time** is the part of every task beyond 50 ms.

These are laboratory values. They compare builds; they do not describe every visitor.

---

## Page Weight

JavaScript and CSS needed for the first render, gzip. Code loaded after an action, such as an export renderer or an engine, is not included.

| Page               |    JavaScript |     CSS |
| ------------------ | ------------: | ------: |
| Fairy Chess Studio |      135.8 KB | 28.7 KB |
| Home               |      125.0 KB | 23.4 KB |
| Batch Export       |      121.2 KB | 25.7 KB |
| Settings           |      114.0 KB | 21.8 KB |
| LaTeX Studio       |      101.9 KB | 17.9 KB |
| Export             |       98.4 KB | 21.5 KB |
| History            |       96.2 KB | 19.0 KB |
| About              |       56.8 KB | 14.5 KB |
| Docs               |       52.4 KB | 12.8 KB |
| Account pages      | up to 52.6 KB | 13.1 KB |

---

## Loading

| Technique                | What it does                                                                              | Where                              |
| ------------------------ | ----------------------------------------------------------------------------------------- | ---------------------------------- |
| Prerendered HTML         | A public page is readable before any script runs                                          | `scripts/prerender.mjs`            |
| One chunk per page       | A visitor downloads only the page they open                                               | `src/app/routes/pages.ts`          |
| One start-up file        | Code that every page needs is one file instead of many small ones                         | `vite.config.js`                   |
| Styles first             | Scripts are requested at low priority, so the styles arrive and the page is painted first | `scripts/prerender.mjs`            |
| Panels in the background | LaTeX Studio loads its editor, dialogs and tabs while the visitor reads the page          | `src/views/latex/studioPanels.ts`  |
| Load before switching    | The current page stays visible until the next page's code has arrived                     | `src/app/routes/loadedLocation.ts` |
| Load on intent           | Pointing at an internal link starts loading its page                                      | `prefetchOnIntent`                 |
| Engines on demand        | Stockfish is downloaded when an analysis starts; Popeye is prepared with its panel        | `src/lib/engines/`                 |
| Export on demand         | The ZIP writer is imported when files are packed on the export page                       | `src/modules/export/delivery/`     |
| Long-lived cache         | Hashed scripts, styles and fonts are cached for a year, piece images for a day            | `public/_headers`                  |

Engine downloads, before compression:

| Engine            |   Size |
| ----------------- | -----: |
| Popeye 4.103      | 0.7 MB |
| Stockfish 19 Lite | 1.8 MB |
| Stockfish 18 Lite | 7.3 MB |

---

## Runtime

**Rendering**

- History shows 24 cards at a time and adds more 600 px before the end of the list.
- Navigation notifies only components that read the address. A link does not re-render when the page changes.

**Work off the main thread**

- Stockfish and Popeye run in Web Workers. Stockfish output reaches the interface at most every 100 ms.
- SVG files in a ZIP are compressed by the browser's own `CompressionStream`.

**Long tasks**

- Raster export gives control back to the page when it has worked for 8 ms between drawing steps.
- The ZIP writer reads four files at a time, which limits both memory and pauses.

**Memory**

Every cache has an upper bound:

| Cache                  | Limit                      | Where                                             |
| ---------------------- | -------------------------- | ------------------------------------------------- |
| Piece images           | 216                        | `src/lib/pieces/pieceLoader.ts`                   |
| Piece SVG sources      | 216                        | `src/lib/pieces/pieceSvg.ts`                      |
| High-resolution pieces | 48 images, 16.8 megapixels | `src/lib/pieces/pieceResolution.ts`               |
| Saved engine results   | 80                         | `src/modules/analysis/session/evaluationStore.ts` |

Simultaneous requests for the same piece image share one download.

---

## Core Operations

Desktop browsers on one Linux computer.

| Operation                               | Chromium | Firefox |  WebKit |
| --------------------------------------- | -------: | ------: | ------: |
| QR code for two-factor sign-in          |  0.13 ms | 0.14 ms | 0.11 ms |
| ZIP of ten 3 MB PNG and ten SVG files   |    53 ms |   45 ms |   59 ms |
| Longest pause while that ZIP is written |     5 ms |    5 ms |   11 ms |

| Module                       | Size, gzip |
| ---------------------------- | ---------: |
| `src/lib/routing` and `Link` |     0.5 KB |
| `src/lib/zip`                |     1.2 KB |
| `src/lib/qr`                 |     2.3 KB |

---

## Rules for Changes

1. **Measure first.** Describe the slow case, its data and its device before changing code.
2. **Change one thing** and measure again under the same conditions.
3. **Keep the output identical.** A faster export must produce the same picture.
4. **Bound every cache** and release canvases, object URLs, workers and listeners.
5. **Do not add a package** for something the browser or a small module can do. See [ADR-017](../architecture/DECISIONS.md#adr-017-own-routing-zip-and-qr-code).

---

## How to Measure

| Question                  | Tool                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------ |
| Weight of every page      | `pnpm build`, or `node scripts/check-bundle.ts` for an existing `dist/`              |
| What a page loads and why | `dist/.vite/manifest.json`                                                           |
| Paint times and layout    | Lighthouse or the Performance panel, in a private window, on a production build      |
| Live site                 | [PageSpeed Insights](https://pagespeed.web.dev/analysis?url=https://chessvision.org) |

Never measure the development server: it serves unbundled, unminified modules.
