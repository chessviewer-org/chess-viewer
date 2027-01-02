# Architecture

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Import Conventions](#import-conventions)
- [Routing](#routing)
- [Build, Prerender and Hosting](#build-prerender-and-hosting)
- [State Management](#state-management)
- [Board Rendering](#board-rendering)
- [Export System](#export-system)
- [Authentication and Cloud Sync](#authentication-and-cloud-sync)

---

## Overview

ChessViewer is a Preact single-page app with build-time prerendering for its public routes. Editing, rendering and export all run in the browser. `src/lib/routing` handles client navigation; the host serves the prerendered HTML for known routes and falls back to `index.html` for everything else.

The app has three workspaces that share one editor:

- **Standard** (`/`) — orthodox FEN editor and diagram generator
- **Fairy Chess Studio** (`/fairy-chess`) — neutral and rotated symbols, 162 named Popeye walks, all 242 Popeye conditions and 38 options, and Popeye 4.103 solving
- **LaTeX Studio** (`/latex`) — turns up to 100 positions into `skak`, `chessboard` or `diagram` (`chess-problem-diagrams`) markup

Two more pages share the editor's styling: **Batch Export** (`/advanced-fen`) exports up to 10 positions at once, and **Export** (`/export`) sets the board style and output for the current position.

Optional sign-in syncs history and settings through a hand-written Supabase client protected by row-level security.

**Core principles:**

- Functional components and hooks only — no class components
- The board is a DOM grid; exports are drawn on an off-screen canvas or written as SVG
- Local storage is the source of truth; cloud sync is opt-in and layered on top
- Every page is lazy-loaded through one cached dynamic import
- TypeScript 7 strict mode throughout (the TypeScript 6 API package is used only by ESLint)
- There is no active service worker: `public/sw.js` retires legacy workers and the inline boot script `src/app/boot/retire-service-worker.js` removes old registrations

---

## Technology Stack

| Category        | Library / Tool                                                  | Version |
| --------------- | --------------------------------------------------------------- | ------- |
| UI framework    | Preact (via `@preact/preset-vite`)                              | 11.x    |
| Language        | TypeScript                                                      | 7.x     |
| Build tool      | Vite (Rolldown bundler, Oxc minifier)                           | 8.x     |
| Styling         | Sass: SCSS modules on a token design system                     | 1.x     |
| Routing         | History API (`src/lib/routing/`) — no library                   | —       |
| Chess domain    | `problemist`                                                    | 0.2.x   |
| Drag and drop   | Custom hooks (`useDragDrop`, `useDragState`) — no library       | —       |
| Page animations | View Transitions API (`navigateWithTransition`)                 | —       |
| Icons           | Embedded Lucide SVG paths (`src/assets/icons/`) — no package    | —       |
| ZIP export      | Own writer (`src/lib/zip/`) on native `CompressionStream`       | —       |
| QR codes        | Own encoder (`src/lib/qr/`)                                     | —       |
| Fonts           | Inter variable, self-hosted in `public/fonts/inter/`            | —       |
| Backend / Auth  | Custom Supabase client (`src/modules/auth/core/Supabase.ts`)    | —       |
| Prerender       | Puppeteer (build time only)                                     | 26.x    |
| Hosting         | Cloudflare Pages (`wrangler pages deploy`); Docker/nginx option | —       |
| Package manager | pnpm                                                            | 12.x    |

> **Preact instead of React** — `@preact/preset-vite` aliases `react` and `react-dom` to Preact at build time. Source code uses the React API; Preact provides it with a smaller runtime. `preact` and `@types/react` coexist in `package.json` for this reason.

> **Chess domain package** — `problemist` provides FEN and Fairy FEN parsing and validation, board types, orthodox move rules, the fairy piece catalogue, Popeye documents and translation, PGN, SVG diagram generation, DPI metadata (`changeDPI`) and all LaTeX markup. It has no dependencies, is published on npm and is developed in [problemist](https://github.com/chessviewer-org/problemist).

> **Icon system** — `lucide-react` is not installed. The SVG path data for the icons in use lives in `src/assets/icons/index.tsx`, and `createLucideIcon` in `src/assets/icons/createIcon.tsx` turns each path list into a component with the Lucide API. Icon paths come from [Lucide](https://lucide.dev); the bundled [notice](../../public/licenses/lucide/LICENSE.txt) covers Lucide ISC and Feather-derived MIT icons.

> **Supabase client** — `@supabase/supabase-js` is not installed. `src/modules/auth/core/Supabase.ts` is a hand-written HTTP client that covers only the APIs in use: Auth (sign-in, sign-up, MFA, sessions), PostgREST queries and RPC calls. The exported `supabase` singleton is the only approved entry point.

> **Routing** — `changeAddress` in `src/lib/routing/address.ts` is the only way to change the address: it writes the history entry and tells every subscriber. Do not call `history.pushState` or `history.replaceState` elsewhere. Components read the address with `usePath`, `useSearch` and `useHistoryState`, navigate with `useNavigate` and link with `src/ui/Link.tsx`.

> **ZIP files** — SVG is compressed by the browser's gzip stream, whose trailer already holds the CRC-32; raster images are stored as they are. Without `CompressionStream` SVG is stored too. ZIP64 is not written, so an archive stays below 4 GB and 65,535 files.

> **QR codes** — byte mode with error correction level M, versions 1–40. All eight masks are drawn and scored in one pass: each module is a byte that holds one bit per mask.

> **Page animations** — `framer-motion` is not installed. `App` provides `navigateWithLoadedPage` through `RoutingProvider`; it loads the page and hands over to `navigateWithTransition` in `src/app/routes/navigation.ts`. A navigation that changes the path runs inside `document.startViewTransition`, resets scroll and cross-fades the pages for 180 ms. Tab switches on Settings, About, Export and Batch Export use the same transition. It falls back to an instant navigation when the API is missing or the user prefers reduced motion (`canAnimateViewTransition`).

---

## Project Structure

`src/` is split into layers. A layer imports only from itself and the layers below it, and `pnpm lint` fails on any import that points upward (`scripts/structure-rules.ts`, tested in `tests/tooling/structure.test.ts`).

| Rank | Layer                | Holds                                                         | May import                  |
| ---- | -------------------- | ------------------------------------------------------------- | --------------------------- |
| 0    | `styles/`, `assets/` | Global Sass layers, fonts, icons, logo                        | —                           |
| 1    | `config/`            | SEO metadata and project links                                | `lib`, `config`             |
| 1    | `lib/`               | Domain-agnostic and chess-core code with no feature knowledge | `lib`, `config`             |
| 2    | `ui/`                | Design system: controls, dialogs, page layout primitives      | `lib`, `config`, `ui`       |
| 3    | `modules/`           | Feature modules, one folder per domain                        | everything below, `modules` |
| 4    | `views/`             | One folder per route; a view never imports another view       | everything below            |
| 5    | `app/`               | Composition root: boot, providers, routing, app shell         | everything                  |

Code shared by two views moves down into a module. Code shared by two modules that has no feature knowledge moves down into `lib/`.

A file does not pass on values from another project file (`export … from '@/…'`): `pnpm lint` reports a `re-export`. Import from the file that defines the value, so a page loads only the code it uses.

Modules may import each other, but never in a circle: `pnpm lint` reports a `module-cycle` for every import that leads back to its own module, lazy imports included. When two modules need each other, move the shared code down, or connect them from `app/`, as `app/accountSync.ts` does for sign-in and history sync.

```
src/
├── index.tsx                      # Entry: hydrate or render, snapshot restore, prefetch
├── embed.ts                       # Entry of /embed: draws one board, without Preact or app code
│
├── app/                           # Composition root
│   ├── App.tsx, AppShell.tsx      # Root providers and navigation shell
│   ├── boot/                      # Inlined into index.html at build time (CSP-hashed)
│   ├── layout/Navbar/             # App navigation bar (depends on auth)
│   ├── routes/                    # Route registry, Router, destination loading, navigation
│   ├── snapshot/                  # Reload snapshot: capture and restore the rendered page
│   └── theme/                     # Theme lifecycle (useAppTheme)
│
├── views/                         # Route pages: <view>/<Name>Page.tsx plus page-only parts
│   ├── home/  fairy/  latex/  export/  advancedFen/  history/
│   └── settings/  auth/  docs/  about/  notFound/
│
├── modules/                       # Feature modules
│   ├── analysis/                  # Analysis tree, engine sessions, move preview
│   ├── appearance/                # Board style, colour picker, theme and piece preferences
│   ├── auth/                      # Supabase client, sessions, MFA, profile, sync storage
│   ├── board/                     # Interactive board, piece palette, drag and drop, mini preview
│   ├── editor/                    # Diagram workspace, FEN tools, database search, drafts
│   ├── export/                    # Raster and SVG rendering, delivery, export state
│   ├── fairy/                     # Fairy setup: symbol palette, catalogue, problem tab, keyword editor
│   ├── history/                   # History store (IndexedDB) and cloud sync
│   └── latex/                     # LaTeX projects and the hand-off from other pages
│
├── ui/                            # Design system
│   ├── layout/                    # PageSidebarLayout, PageTabs, StudioSplit
│   ├── Modal/  DatePicker/  form/  Pagination/  SectionTabs/  PageHeader/
│   ├── hooks/                     # useNotifications
│   └── styles/                    # Shared control, field and dialog styles
│
├── lib/                           # Foundations
│   ├── chess/                     # Board updates, coordinates and app-wide chess constants
│   ├── popeye/                    # Export surface size with the printed problem caption
│   ├── engines/                   # Stockfish and Popeye clients, shared engine core
│   ├── pieces/                    # Piece sets, artwork, loading and SVG sources
│   ├── platform/                  # Browser services: storage, logging, files, view transitions
│   ├── routing/                   # Address changes, routing context and its hooks
│   ├── qr/                        # QR code encoder and SVG path
│   ├── zip/                       # ZIP writer and CRC-32
│   ├── preferences/               # Motion, contrast, colour vision and theme mode
│   ├── history/                   # History entry types shared by modules
│   ├── hooks/                     # Generic hooks: DOM, keyboard, storage, pagination
│   ├── color/  utils/  types/
│
├── config/                        # seo/, docsChapters.ts, projectLinks.ts
├── assets/                        # Fonts, icons, logo
└── styles/                        # Global Sass: layers, abstracts, themes, base, motion
```

Outside `src/`: `public/wasm/<engine>/` holds engine binaries and workers only. `public/licenses/` holds every third-party notice: one folder per component, shared license texts in `texts/`, and an index in `README.md`. Popeye's complete source and its build inputs are published under `public/licenses/popeye/`; the `native/` build workspace is local and ignored by Git. All styling is written in Sass: CSS modules for components and `src/styles/main.scss` for global layers (see [Import Conventions](#import-conventions) and ADR-016).

---

## Import Conventions

One alias, defined once in `tsconfig.json` (`"@/*": ["./src/*"]`). `vite.config.js` and the test loader read it from there through `scripts/path-aliases.mjs`, so the three can never drift apart.

| Import target                                  | Form                                               |
| ---------------------------------------------- | -------------------------------------------------- |
| A file in the same folder or a subfolder of it | `./file`, `./sub/file`                             |
| Anything else inside `src/`                    | `@/layer/path` (e.g. `@/lib/pieces/standInGlyphs`) |
| Packages                                       | the package name                                   |
| `CHANGELOG.md` as raw text                     | `/CHANGELOG.md?raw` (project root)                 |

ESLint enforces this: any `..` path segment in `src/` (static or dynamic `import()`), any former alias (`@utils`, `@constants`, `@app-types`, `@components`, `@pages`, `@hooks`, `@contexts`) and tests reaching `src/` through relative paths are errors. Imports are sorted automatically (`pnpm lint:fix`) into four groups separated by a blank line: packages, `@/` paths, `./` paths, then side-effect style imports, whose relative order is kept.

---

## Routing

The route registry in `src/app/routes/pages.ts` resolves each page through one cached dynamic import. The current page loads before hydration. Client navigation loads the destination's JavaScript and CSS before the transition starts. Links prefetch on pointer, focus or touch intent. Failed imports reach the error boundary, which can retry.

| Path                    | Component              | Prerendered | Indexed |
| ----------------------- | ---------------------- | ----------- | ------- |
| `/`                     | `HomePage`             | yes         | yes     |
| `/fairy-chess`          | `FairyChessPage`       | yes         | yes     |
| `/latex`                | `LatexPage`            | yes         | yes     |
| `/advanced-fen`         | `AdvancedFenInputPage` | yes         | yes     |
| `/export`               | `ExportPage`           | yes         | yes     |
| `/fen-history`          | `FenHistoryPage`       | yes         | no      |
| `/docs`                 | `DocsPage`             | yes         | yes     |
| `/docs/<chapter>`       | `DocsPage`             | yes         | yes     |
| `/about`                | `AboutPage`            | yes         | yes     |
| `/settings`             | `SettingsPage`         | yes         | no      |
| `/auth/sign-in`         | `SignInPage`           | yes         | no      |
| `/auth/sign-up`         | `SignUpPage`           | yes         | no      |
| `/auth/forgot-password` | `ForgotPasswordPage`   | yes         | no      |
| `/auth/reset-password`  | `ResetPasswordPage`    | yes         | no      |
| `/auth/mfa`             | `MfaChallengePage`     | yes         | no      |
| `*`                     | `NotFoundPage`         | `404.html`  | no      |

Legacy paths (`/support`, `/donate`, `/download`) redirect with 301 in `public/_redirects`.

---

## Build, Prerender and Hosting

`pnpm build` runs four steps:

1. **`vite build`** — bundles the app. The `inline-scripts` plugin in `vite.config.js` compiles each `src/app/boot/*.js` file with esbuild and inlines it into `index.html`; the `embed-page` plugin writes `embed.html` with `src/embed.ts` inlined the same way.
2. **`scripts/update-csp-hash.mjs`** — hashes every inline script and writes the hashes into the `script-src` directive of `dist/_headers`. No inline script runs without a matching hash.
3. **`scripts/prerender.mjs`** opens each route from `scripts/prerendered-routes.mjs` in headless Chrome, waits for the page to settle and writes the HTML. Each route includes stylesheet links in its head so the first paint uses the route's styles. Hashed CSS files are shared across pages and reusable from the browser cache. A prerendered page carries its own styles in the HTML and keeps their `<link>` elements disabled, so nothing blocks its first paint and client navigation loads only the files a new page adds. Whatever a visitor does before hydration — presses, keys, typed text, ticked boxes, pieces and arrows dragged with a mouse — is remembered by `src/app/boot/early-input.js` and repeated in the same order once the page is ready; a step whose target has changed by then is left out.
4. **`scripts/check-bundle.ts`** — fails the build when any page loads more than 145 KB of JavaScript or 30 KB of CSS (gzip).

**SEO metadata** — the `Seo` component writes the title, description, robots, canonical, Open Graph/Twitter tags and JSON-LD into `document.head`, updating existing tags rather than adding duplicates. Prerendered pages therefore ship their metadata in `<head>`, and client navigation keeps it current. Route descriptions live in `src/config/seo/seoRoutes.ts`.

**Embedded board** — `/embed` is a separate page (`embed.html`) with its one script (`src/embed.ts`) inlined, so it loads nothing but piece images. It reads `fen` or `popeye`, `orientation`, `light`, `dark`, `pieces` and `shapes` (the artwork of letter pieces, such as `CY-Q90`) from its address (`src/modules/embed/embedAddress.ts`), draws an SVG board that links to the editor, and shows a message when a value is invalid. `public/_headers` and `infra/nginx.conf` allow framing for this page only. Snippets stay on other websites for years, so the address format may grow but must not change.

**Reload snapshot** — on `pagehide` the app stores the rendered `#root` HTML, keyed by build and a fingerprint of local and session storage. The build puts `route-guard.js` last in the head: on reload it writes the stylesheets the page was using, so the first frame is already styled, and restores the HTML before scripts load. `index.tsx` then loads the page, brings back the panels that were open (`src/lib/platform/lazyPanel.ts`) and hydrates on top of the restored page. Choices that belong to one visit, such as a filter or a page number, live in `sessionStorage` through `useViewState`, so the first render matches the restored page. When there is no matching snapshot, a prerendered page that does not fit the current URL or local state is hidden until the app renders (`prerender-stale`) or rendered from scratch (`prerender-dirty`).

**Files for crawlers and agents** — `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt` and `public/.well-known/ai-catalog.json`.

**Hosting** — The `deploy` job in `.github/workflows/ci.yml` deploys the `dist/` artifact of a push to `master` to Cloudflare Pages, only after the quality, build and dependency-audit jobs pass. `public/_headers` sets the security headers, CSP and cache lifetimes; hashed assets in `/static/*` and fonts are cached for a year. Cloudflare also injects its cookieless Web Analytics beacon at the edge. `reportVisit` sends one empty request per page load to the anonymous [visitor count](../guides/DATABASE.md#visitor-count). An `infra/Dockerfile` with `infra/nginx.conf` remains for self-hosting the same `dist/`.

---

## State Management

| Layer            | Tool                             | Examples                                                                |
| ---------------- | -------------------------------- | ----------------------------------------------------------------------- |
| Component state  | `useState`                       | Modal open/close, form values                                           |
| Derived state    | `useMemo`                        | Parsed FEN → board array                                                |
| Cross-tree state | Context API                      | FEN batch list, modal state                                             |
| Persistence      | localStorage (`useLocalStorage`) | Theme, settings, current boards, move trees, LaTeX project              |
| Local database   | IndexedDB                        | FEN history cards, engine results                                       |
| Drag state       | `useDragDrop`, `useDragState`    | Active piece, drag origin                                               |
| Cloud sync       | Supabase                         | Settings KV via `syncStorage.ts`; history cards via `cloudSync.ts` RPCs |

Writes are debounced, and `pendingWrites.ts` flushes them before the page hides. All hydration uses `safeJSONParse`. History cards sync one by one through the `push_history_cards` and `pull_history_cards` RPCs; field-level changes from different devices are merged and true conflicts are kept on the card.

Drag state must not be mirrored into React state. Doing so re-renders all 64 memoized squares on every pointer move.

---

## Board Rendering

### Display board

The interactive board is a CSS grid: `InteractiveBoard` renders eight `BoardRank` rows (`role="row"`, `display: contents`) of `DroppableSquare` cells (`role="gridcell"`), each holding a `DraggablePiece`. `useBoardKeyboard` adds keyboard editing through `aria-activedescendant`. Squares are memoized, so a move or cursor change only reconciles the affected ranks.

Piece images are same-origin SVGs in `/piece/<set>/` and `/fairypiece/<set>/`. A bounded, source-keyed cache shares loaded and in-flight images, and the board and the exporter use the same `HTMLImageElement`. Fairy letter glyphs are decoded only when the board or the selected palette needs them.

### Export canvas

`createUltraQualityCanvas()` in `canvasRenderer.ts` draws an off-screen `HTMLCanvasElement`:

- Board pixels: `round((cm / 2.54) × 300 × multiplier)`
- `getMaxCanvasSize()` caps each side at 16,384 px on Safari, 8,192 px on high-density phone screens and 32,767 px elsewhere; `getMaxCanvasArea()` caps iPhone and iPad at 4,090² px in total
- After every `canvas.toBlob()`: `canvas.width = 0; canvas.height = 0` — mandatory for Safari GPU memory release

---

## Export System

See [EXPORT_PIPELINE.md](../reference/EXPORT_PIPELINE.md) for the full reference.

1. The download button in the CommandBar opens `/export` (Board Style and Export Settings tabs).
2. The user picks formats (PNG, JPEG, SVG — several at once), quality (1×–4×), board size (4, 6, 8 cm or a custom value between 4 and 8) and file names.
3. PNG/JPEG: `createRasterBlob()` renders on the main-thread canvas, then `changeDPI()` writes the DPI metadata.
4. SVG: `generateBoardSVG()` embeds every piece as a vector shape, plus the fairy legend and source notation when present.
5. Files are saved separately through `<a download>` (`saveBlob.ts`), packed into a ZIP (`zipFiles.ts`), or written into a folder with the File System Access API (`saveToFolder.ts`); browsers without it receive a ZIP.
6. Batch export on `/advanced-fen` repeats this for every position and packs the files into a ZIP with `zipFiles()`.

---

## Authentication and Cloud Sync

Authentication is optional; the app is fully functional without an account. All auth code lives in `src/modules/auth/`, and nothing outside it calls Supabase directly.

| Module                       | Role                                                  |
| ---------------------------- | ----------------------------------------------------- |
| `core/Supabase.ts`           | Singleton client: Auth, PostgREST, RPC                |
| `core/AuthProvider.tsx`      | Session state from one `INITIAL_SESSION` listener     |
| `storage/syncStorage.ts`     | The only approved interface to the `user_data` table  |
| `storage/dataMigration.ts`   | One-time localStorage → Supabase migration on sign-in |
| `mfa/`                       | TOTP enrolment, challenge and management              |
| `profile/profile.ts`         | Display name                                          |
| `security/securityEvents.ts` | Recent sign-in events                                 |

`syncStorage.set(key, value)` upserts into `user_data`; RLS enforces `auth.uid() = user_id`, so no user can read another user's rows. It never rejects: network and database errors are logged and returned as `'error'`. Concurrent reads for the same user and key share one in-flight request.

Accessibility preferences (`useColorVision`, `useContrast`, `useReducedMotionPreference` in `useVisualPreferences.ts` and `useMotionPreferences.ts`) hydrate from the cloud on an idle callback after first paint, so they never block rendering.

Database searches need a Cloudflare Turnstile token (`humanVerification.ts`) before the proxy forwards the FEN to Lichess or ChessDB. Fairy positions are never sent to these services.

---

_Last updated: December 2026_
