# ChessViewer

[![License: AGPL-3.0-only](https://img.shields.io/badge/License-AGPL--3.0--only-blue.svg?style=flat-square)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](CONTRIBUTING.md)

ChessViewer is a browser-based chess diagram editor. Set up any position — orthodox or fairy — choose how the board looks, and export a sharp image at the resolution you need, or LaTeX for a book. No installation, no account required.

**[Open the chess diagram editor](https://chessvision.org/)** · [Report a bug](https://github.com/chessviewer-org/chess-viewer/issues) · [Request a feature](https://github.com/chessviewer-org/chess-viewer/issues)

---

![Standard editor with the board, piece palette, board tools and database search](docs/assets/screenshot-home.png)

|                                     Fairy Chess Studio                                     |                                      LaTeX Studio                                       |
| :----------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: |
| ![Popeye solving a helpmate with a grasshopper](docs/assets/screenshot-fairy-analysis.png) | ![Three problem diagrams on a print preview](docs/assets/screenshot-latex-document.png) |

---

## Getting started

**Requirements:** Node.js 26.x, pnpm 12.15 or later (the exact pnpm release is pinned in `package.json`).

```bash
git clone https://github.com/chessviewer-org/chess-viewer.git
cd chess-viewer
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
pnpm build      # production build → dist/
pnpm validate   # typecheck, lint, format check, tests
```

### Podman on Linux

Run the production container with rootless Podman. The launcher binds to localhost, checks readiness and prints the URL.

```bash
cd infra
./chess-viewer up                     # build and run at http://localhost:3000
./chess-viewer start                  # start with the existing container or image
./chess-viewer restart                # restart the existing container
./chess-viewer logs                   # follow request and error logs
./chess-viewer down                   # remove the local container
```

`PORT=8081 ./chess-viewer up` selects a different host port. After a successful build, `up` replaces the launcher-managed `chess-viewer-local` container.

### Compose

Run from the repository root.

```bash
docker compose -f infra/docker-compose.yml up --build -d web
docker compose -f infra/docker-compose.yml --profile dev up --build dev
infra/smoke-test.sh http://127.0.0.1:3000
```

`web` listens on `127.0.0.1:3000` by default; set `CHESS_VIEWER_BIND` and `CHESS_VIEWER_PORT` to change it. Accounts, cloud sync and database search need the public client settings at build time: export `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_DB_SEARCH_PROXY_URL` and `VITE_TURNSTILE_SITE_KEY` before `up --build`; without them those features are unavailable. The container runs nginx as an unprivileged user on a read-only filesystem with all capabilities dropped, answers only `GET` and `HEAD`, and its base images are pinned by digest and kept current by Dependabot. `infra/smoke-test.sh` checks routes, methods and security headers; CI runs it against every image change.

---

## What it does

- **Board editor** — drag pieces onto any square or pick one and click, with undo and redo, a live piece count and full keyboard editing
- **Board tools** — highlight squares and draw arrows on screen; mirror, rotate or shift the position and swap its colours; set the side to move, castling rights and en passant square; optionally allow only legal moves
- **FEN input** — paste any FEN string with real-time validation; [batch FEN export](https://chessvision.org/advanced-fen) supports up to 10 FEN, Fairy FEN or Popeye positions at once, with file import
- **[Fairy Chess Studio](https://chessvision.org/fairy-chess)** — neutral and rotated symbols, 162 named Popeye walks grouped by family, all 242 Popeye conditions and 38 options, and Popeye `.inp` import/export in English, German or French, including multi-problem collections
- **Computer analysis** — local Stockfish 18/19 Lite analysis in Standard Chess and Popeye 4.103 composition solving in Fairy Chess, with move previews, settings, browser-side WebAssembly workers and analysis download as PGN or text
- **[Export a chess diagram](https://chessvision.org/export)** — PNG, JPEG, or SVG at four quality presets (300–1200 DPI) and board sizes from 4 to 8 cm; save files separately, as a ZIP, or into a folder (Chrome and Edge); DPI metadata is embedded in PNG and JPEG; copy a PNG to the clipboard or share a link to the position
- **[LaTeX Studio](https://chessvision.org/latex)** — turn up to 100 positions into `skak`, `chessboard` or `diagram` (`chess-problem-diagrams`) markup, with author, source, award, stipulation, piece count, solutions, highlights and arrows; copy the code or download a `.tex` that compiles with pdfLaTeX, with the exact install command shown
- **Board customisation** — 20 piece sets, 20 preset themes including a black-and-white print theme, book-style hatched dark squares, custom colour picker and saved custom presets
- **Position history** — autosaved drafts, favourites, archive, titles, notes and tags, freshness indicators, filters and full-text search; JSON export and import
- **Database search** — look up orthodox positions on Lichess and ChessDB (after a Cloudflare Turnstile check), or open them in PDB and YACPDB
- **Accessibility** — full keyboard board editing with screen-reader announcements, high-contrast mode, colour-vision modes, reduced motion and adjustable drag sensitivity
- **Optional account** — sign in to sync your history and settings across devices via Supabase; rows are owner-scoped by row-level security; optional TOTP two-factor authentication; self-service account deletion

---

## Documentation

Technical documentation lives in [`docs/`](docs/README.md): architecture, design decisions, [engine integration](docs/reference/ENGINES.md), the fairy chess and LaTeX references, the export pipeline, accessibility and performance audits.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide. The short version:

```bash
git checkout -b fix/your-fix
pnpm validate
git commit -m "fix: brief description"
git push origin fix/your-fix
# open a pull request against master
```

Every PR must reference an open issue (`Closes #N`) and pass CI before it can be merged.

---

## Security and privacy

Board rendering, engine analysis and export run entirely client-side. Database searches and optional cloud sync send data only when used. There are no ads or tracking cookies; visits are counted in aggregate with cookieless Cloudflare Web Analytics.

Optional cloud sync stores data in Supabase with row-level security: only the authenticated user can read or write their own rows.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

---

## Tech stack

Preact 11, TypeScript 7, Vite 8 (Rolldown/Oxc), Sass (SCSS modules), wouter, fflate. FEN, Fairy FEN, Popeye, move rules and LaTeX output come from [`problemist`](https://github.com/chessviewer-org/problemist), a zero-dependency package maintained by the same organisation. Public routes are prerendered at build time with Puppeteer and hosted on Cloudflare Pages. TypeScript 6’s API package is used only by ESLint, following Microsoft’s recommended setup for TypeScript 7. No active service worker.

Supabase is used for auth and cloud sync via a custom hand-written client (`src/modules/auth/core/Supabase.ts`) — the `@supabase/supabase-js` SDK is not installed. Icons are Lucide SVG paths embedded directly in `src/assets/icons/` under the [Lucide and Feather notices](public/licenses/lucide/LICENSE.txt) — `lucide-react` is not installed. Page transition animations are CSS-based — `framer-motion` is not installed.

---

## License

ChessViewer application code is licensed under the
[GNU Affero General Public License, version 3 only](LICENSE)
(`AGPL-3.0-only`). &copy; 2026 Khatai Huseynzada.
Bundled engines, icons, fonts and chess piece artwork retain their own licenses;
see [third-party notices](public/licenses/README.md) and
[piece-set attribution](public/piece/ATTRIBUTION.md).
