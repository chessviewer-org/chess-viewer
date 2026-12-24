# ChessViewer — Documentation

Technical documentation for ChessViewer. ChessViewer is a rolling release: `master` is always what runs on [chessvision.org](https://chessvision.org), and changes are listed by month in [CHANGELOG.md](../CHANGELOG.md).

- Source: [github.com/chessviewer-org/chess-viewer](https://github.com/chessviewer-org/chess-viewer)
- Live site: [chessvision.org](https://chessvision.org/)
- User guide: [ChessViewer documentation](https://chessvision.org/docs)
- Issues: [GitHub Issues](https://github.com/chessviewer-org/chess-viewer/issues)

---

## Architecture

- [Architecture](architecture/ARCHITECTURE.md) — stack, project structure, routing, build and prerender, hosting, state, rendering, auth
- [Decisions](architecture/DECISIONS.md) — architectural decision records (ADRs)

## Reference

- [Computer analysis](reference/ENGINES.md) — Stockfish and Popeye workflows, worker delivery, settings, licenses and matching source
- [Fairy Chess](reference/FAIRY_CHESS.md) — Fairy FEN, neutral and rotated symbols, named Popeye walks, Popeye files
- [LaTeX Studio](reference/LATEX_EXPORT.md) — the `/latex` page, `skak` / `chessboard` / `diagram` markup, document settings, TeX installation, safety gates
- [Export Pipeline](reference/EXPORT_PIPELINE.md) — quality presets, resolution tables, pipeline flow, browser limits, file reference
- [FEN Notation](reference/FEN.md) — FEN format, validation rules, parser
- [Accessibility](reference/ACCESSIBILITY.md) — current status, known gaps, planned improvements
- [Performance](reference/PERFORMANCE.md) — payload and PageSpeed audits with measurements

## Guides

- [FAQ](guides/FAQ.md) — common questions from users and contributors
- [Code Structure](guides/CODE_STRUCTURE.md) — file layout, `pnpm new` templates, checked rules
- [Code Quality Setup](guides/LINTING_SETUP.md) — oxlint, ESLint, Stylelint, oxfmt, Husky, commitlint, TypeScript
- [Roadmap](../ROADMAP.md) — implemented features, priorities, known technical debt

## Root-Level Files

- [CHANGELOG.md](../CHANGELOG.md) — version history by month
- [CONTRIBUTING.md](../CONTRIBUTING.md) — setup, quality gates, PR process
- [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) — community standards
- [SECURITY.md](../SECURITY.md) — vulnerability reporting

---

## Screenshots

| Page               | Screenshot                                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Standard editor    | [screenshot-home.png](assets/screenshot-home.png)                                                                                                                                                                  |
| Fairy Chess Studio | [symbols](assets/screenshot-fairy-chess.png), [named pieces](assets/screenshot-fairy-named-pieces.png), [Popeye analysis](assets/screenshot-fairy-analysis.png), [Problem tab](assets/screenshot-fairy-popeye.png) |
| LaTeX Studio       | [diagrams](assets/screenshot-latex-diagrams.png), [document](assets/screenshot-latex-document.png), [export](assets/screenshot-latex-export.png)                                                                   |
| Export             | [board style](assets/screenshot-export.png), [export settings](assets/screenshot-export-settings.png)                                                                                                              |
| Batch export       | [positions](assets/screenshot-advanced-fen.png), [preview](assets/screenshot-advanced-fen-preview.png)                                                                                                             |
| History            | [screenshot-history.png](assets/screenshot-history.png)                                                                                                                                                            |
| Settings           | [screenshot-settings.png](assets/screenshot-settings.png)                                                                                                                                                          |
| Sign in / sign up  | [sign in](assets/screenshot-sign-in.png), [sign up](assets/screenshot-sign-up.png)                                                                                                                                 |

The link preview is [public/og-image.png](../public/og-image.png) (1200 × 630), used for
`og:image` and `twitter:image`. The repository social card is
[social-card.png](assets/social-card.png) (1280 × 640), sized for GitHub's
**Settings → Social preview**.

---

## Quick Reference

### Commands

```bash
pnpm dev              # dev server on :3000
pnpm build            # vite build + CSP hashes + prerender → dist/
pnpm preview          # serve dist/ on :4173
pnpm validate         # typecheck + lint + format:check + test (the CI contract)
pnpm test             # strict unit tests (node:test), stops at the first failure
pnpm test:coverage    # unit tests plus the CI coverage gates
pnpm mutate <file>    # mutation test: do the tests notice changes in this file?
pnpm typecheck        # tsc --noEmit — must be 0 errors
pnpm check            # auto-fix and format everything, then typecheck and test
pnpm new              # create a component, hook, util, page or test from its template
pnpm lint             # oxlint, ESLint, Stylelint, structure and unused exports — must be 0 errors
pnpm lint:fix         # auto-fix with all three linters (also sorts imports)
pnpm format           # oxfmt write
pnpm pieces:fairy     # regenerate public/fairypiece from the base sets
```

### For New Contributors

1. Read [Architecture](architecture/ARCHITECTURE.md) for the system overview and file locations.
2. Check [Decisions](architecture/DECISIONS.md) for the rationale behind key choices.
3. Review [Export Pipeline](reference/EXPORT_PIPELINE.md) before touching canvas or export code, and [Fairy Chess](reference/FAIRY_CHESS.md) before touching FEN parsing.
4. Run `pnpm validate` — all four gates must pass before opening a PR.

---

_Last updated: November 2026_
