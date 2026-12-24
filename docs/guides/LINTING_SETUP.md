# Code Quality Setup

oxlint, ESLint, Stylelint, oxfmt, Husky, lint-staged, commitlint and TypeScript configuration reference for ChessViewer. File layout and templates are in [Code Structure](CODE_STRUCTURE.md).

All tools are already installed and configured in the repository. This document explains what each tool does and how to use it.

---

## Tools

| Tool         | Purpose                                         | Config file            |
| ------------ | ----------------------------------------------- | ---------------------- |
| oxlint       | Fast first-pass linter                          | `.oxlintrc.json`       |
| ESLint 9     | Type-aware and project-specific rules           | `eslint.config.js`     |
| Stylelint 17 | SCSS linting                                    | `stylelint.config.mjs` |
| oxfmt        | Code formatting                                 | `.oxfmtrc.json`        |
| Husky 9      | Git hooks                                       | `.husky/`              |
| lint-staged  | Run linters only on staged files                | `.lintstagedrc.json`   |
| commitlint   | Enforce Conventional Commits on commit messages | `.commitlintrc.json`   |
| TypeScript 7 | Type checking — zero errors required            | `tsconfig.json`        |

---

## Daily Commands

```bash
# Fix and format everything, then run every gate including the tests
pnpm check         # lint:fix + format + typecheck + test:coverage

# Run all four quality gates without changing files (required before every push)
pnpm validate      # typecheck + lint + format:check + test

# Individual gates
pnpm typecheck     # tsc --noEmit — 0 errors required
pnpm lint          # oxlint, ESLint, Stylelint, structure rules, unused exports
pnpm lint:fix      # the same three linters with auto-fix
pnpm structure     # file and folder rules only
pnpm deadcode      # exports that nothing uses, or that only tests use
pnpm format        # oxfmt write
pnpm format:check  # oxfmt check without writing
pnpm test          # node:test unit tests in tests/<area>/*.test.ts (strict, see below)
pnpm test:coverage # the same run with the coverage gates CI enforces
pnpm test:e2e      # the built site in real browsers (needs dist/, see below)
pnpm mutate <file> # check that the tests notice changes in one source file
```

### Test policy

`scripts/run-tests.mjs` runs every `tests/<area>/*.test.ts` file through `node:test`
and treats the suite as one contract. A run is green only when all of the
following hold; otherwise it exits non-zero and prints a summary that names the
file, line, test and the exact failure:

| Rule               | What fails                                                                                                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fail fast          | The first failing test stops the run. Later tests in the same file are not executed and later files are cancelled, so one root cause is reported instead of a cascade.             |
| Every test asserts | A test that makes no `node:assert` call fails as "made no assertions, so it cannot fail and proves nothing". This also catches loops that iterate over an empty list.              |
| No silent console  | `console.warn`/`console.error` during a test fails that test with the captured text. Expected output must be mocked and asserted (`captureConsole` in `tests/support/globals.ts`). |
| No leaked errors   | An unhandled rejection or uncaught exception, including one thrown by a timer after the test returned, fails the test that caused it.                                              |
| Nothing hidden     | Skipped or todo tests and a run with zero tests fail. ESLint also rejects `.only`, `.skip`, `.todo` and the `skip`/`todo`/`only` options in `tests/`.                              |
| Bounded time       | Each test has a 60 s timeout.                                                                                                                                                      |
| Exact locations    | Test files and the source they load are transformed with inline source maps and run with `--enable-source-maps`, so stack traces and coverage point at real TypeScript lines.      |

`pnpm test:coverage` adds the gates CI runs (`COVERAGE_THRESHOLDS`,
`MIN_FILE_LINE_COVERAGE` and `MAX_UNTESTED_MODULES` in `scripts/run-tests.mjs`):
line 97 %, branch 93 % and function 93 % over the modules the tests load, at
least 75 % of the lines in every single file, and at most 1 module under `src/`
that no test loads at all. These numbers are a ratchet set at the
measured level: coverage may rise, never fall, and a new module without a test
fails the run. Raise them when coverage improves.

Two things keep the run fast without skipping a check:

- **Transform cache** (`scripts/test-transform.mjs`): each source is transpiled
  once and kept in `node_modules/.cache` under a hash of its content. A changed
  or damaged entry is made again.
- **Longest first** (`scripts/test-order.ts`): files run on every CPU thread,
  new files first and then by the time they took last.

Pass explicit files to run a subset: `node scripts/run-tests.mjs tests/auth/signInFlow.test.ts`.
Only existing `tests/<area>/*.test.ts` paths are accepted.

Tests are grouped by domain in `tests/<area>/`; shared helpers live in
`tests/support/`.

### Browser tests

`pnpm test:e2e` opens the built site in Chromium, Firefox and WebKit (the engines
of Chrome, Edge and Brave, of Firefox and Zen, and of Safari), plus an Android and
an iPhone screen size. `e2e/server.ts` serves `dist/` with the rules in `_headers`,
so the content security policy is the one visitors get. Every test also fails on an
uncaught error, a console error or a failed request.

| File                 | What it checks                                                                      |
| -------------------- | ----------------------------------------------------------------------------------- |
| `e2e/pages.spec.ts`  | Every prerendered route opens, fits the screen width and shows its images           |
| `e2e/board.spec.ts`  | Dragging, tapping, Stockfish and copying the board image                            |
| `e2e/export.spec.ts` | PNG, JPEG and SVG of a fairy position have full size and show the same picture; ZIP |

```bash
pnpm exec playwright install chromium firefox webkit # once
pnpm build
pnpm test:e2e
pnpm test:e2e --project=webkit e2e/export.spec.ts    # one browser, one file
```

Set `E2E_SITE` to test another build folder. In CI the job runs on the build
artifact, and a failure stops the deployment. WebKit on Linux is close to Safari but
not identical: check a real iPhone before a large release.

### Mutation testing

Coverage shows which lines ran, not whether a test would notice a mistake in
them. `pnpm mutate src/modules/export/render/canvasExporter.ts` makes one small
change at a time (a flipped condition, a removed call, a number that is off by
one) and runs the nearest suites that execute the changed line. The changed code exists only in
memory; the file on disk is never touched. Every line printed as `survived` is a
change no test noticed: add a test for it, or confirm that the change makes no
difference. Run it for the file you changed when it handles user data, sync,
sign-in or export. `--max` limits the number of changes, `--suites` the suites
per change and `--jobs` the parallel runs. The first run measures every related
suite; later runs reuse those measurements from `node_modules/.cache/mutate`
until a file the suite depends on changes.

### Unused exports

`pnpm deadcode` (part of `pnpm lint`) fails for an export that nothing imports,
that only its own file uses, or that only tests use. Delete it, or remove the
`export` keyword. The rules are in `scripts/dead-exports.ts` and are tested in
`tests/tooling/deadExports.test.ts`.

---

## oxlint

Configured in `.oxlintrc.json`. It runs first because it checks the whole repository in under a second. The `correctness`, `suspicious` and `perf` categories are errors for the `typescript`, `react`, `jsx-a11y`, `import`, `unicorn`, `promise` and `node` plugins.

Warnings fail the gate (`--deny-warnings`). `jsx-a11y/prefer-tag-over-role` is off because custom ARIA widgets such as `role="dialog"`, `role="gridcell"` and `role="combobox"` are valid and have no drop-in native element. `.oxlintrc.json` lists the nine files that are exempt from `react/set-state-in-effect` because their effects synchronize with an external system (engine sessions, storage, recovery tokens).

---

## ESLint

Configured in `eslint.config.js` (flat config). It covers what oxlint cannot, and `eslint-plugin-oxlint` turns off the rules oxlint already runs:

- `typescript-eslint` strict rules, without `no-non-null-assertion`, `no-dynamic-delete` and `no-invalid-void-type`
- Type-aware promise rules in `src/` and `tests/`: `no-floating-promises`, `no-misused-promises` (conditions only), `await-thenable`. Mark an intentional fire-and-forget call with `void`
- `eslint-plugin-react-hooks` — `rules-of-hooks` and `exhaustive-deps` are errors
- `eslint-plugin-react` — `jsx-key`, `jsx-no-target-blank`, `no-array-index-key`
- `eslint-plugin-react-refresh` — Vite HMR compatibility
- `eslint-plugin-simple-import-sort` — import and export order (see [Import Conventions](../architecture/ARCHITECTURE.md#import-conventions))
- `no-restricted-imports` and `no-restricted-syntax` — the single `@/` alias: no `..` segments in `src/`, no former aliases, no relative imports of `src/` from tests

Notable rules:

- `@typescript-eslint/no-explicit-any` and `@typescript-eslint/no-unused-vars` (names starting with `_` are ignored)
- `as unknown as T` is an error in `src/`: narrow the value with a type guard
- `eqeqeq` (except `== null`), `no-var`, `prefer-const`, `no-debugger`
- `no-console` is off; use `src/lib/platform/logger.ts` in application code

Every rule is an error and `pnpm lint` passes `--max-warnings=0`. ESLint ignores `eslint-disable` comments (`noInlineConfig`): fix the code instead.

Ignored paths: `dist/`, `build/`, `.wrangler/`, `node_modules/`, `.tmp/`, `supabase/` (Deno code), `archive/` and the generated engine files in `public/wasm/`.

---

## Stylelint

Configured in `stylelint.config.mjs` on top of `stylelint-config-standard-scss`. Formatting rules are off because oxfmt owns layout.

Hex colors are allowed only in `src/styles/themes/` and `src/styles/abstracts/_palette.scss` (`color-no-hex`). Everywhere else use a theme token, `color(…)`, or a fixed color, `palette(…)`.

Rules whose auto-fix changes rendering are off on purpose:

- `selector-not-notation` — merging `:not(a):not(b)` into `:not(a, b)` lowers specificity
- `length-zero-no-unit` — `@property` `initial-value` and `var()` fallbacks need `0px`
- `declaration-property-value-keyword-no-deprecated` — it rewrites `appearance: button` in the reset
- vendor-prefix and color-function notation rules — prefixes are needed by Safari, and `rgba($color, 0.5)` is a Sass function

---

## oxfmt

Configured in `.oxfmtrc.json`:

- Single quotes in code, double quotes in JSX
- Semicolons required
- 2-space indentation, no tabs
- No trailing commas
- Print width: 80 characters
- LF line endings

`ignorePatterns` excludes generated and vendored files, and oxfmt also honors `.gitignore`. It runs on staged files before every commit.

---

## Husky Hooks

**Pre-commit:** runs `lint-staged`. Staged `src/`, `tests/` and `scripts/` code is fixed with oxlint and ESLint, staged SCSS with Stylelint, and all of it is formatted with oxfmt, along with staged JSON, CSS, Markdown, YAML and HTML files.

**Commit-msg:** runs commitlint to validate the commit message format.

> The hooks call `node_modules/.bin/lint-staged` and `node_modules/.bin/commitlint` and use the `node` on your `PATH`. If your Git client does not load your shell profile (for example a GUI client with nvm), add the `PATH` export to `~/.config/husky/init.sh`, which Husky 9 reads before every hook.

If a hook fails:

```bash
# Fix and format everything, then run every gate including the tests
pnpm check         # lint:fix + format + typecheck + test:coverage

# Re-stage and commit
git add -p
git commit -m "fix: your message"
```

---

## Commit Message Format

This project uses [Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint:

```
type(scope): subject
```

The scope is optional.

| Type       | Use case                                  |
| ---------- | ----------------------------------------- |
| `feat`     | New feature                               |
| `fix`      | Bug fix                                   |
| `docs`     | Documentation only                        |
| `style`    | Formatting, visual-only changes           |
| `refactor` | Code cleanup, no behavior change          |
| `perf`     | Performance improvement                   |
| `test`     | Test additions or corrections             |
| `chore`    | Maintenance, dependency bumps             |
| `ci`       | CI/CD changes                             |
| `build`    | Build system or external dependency setup |
| `revert`   | Revert a previous commit                  |

Rules: lowercase type, non-empty subject, no trailing period, header at most 100 characters.

**Valid:**

```
feat: add URL-based position sharing
fix(board): piece drag offset on touch devices
refactor: consolidate export dimension calculation
docs: update export pipeline reference
```

**Invalid:**

```
Added new feature          # missing type
FEAT: add dark mode        # type must be lowercase
feat: add feature.         # trailing period
update: change colours     # "update" is not an allowed type
```

---

## TypeScript

TypeScript strict mode is enforced via `tsconfig.json`. `tsc` comes from TypeScript 7 (`@typescript/native`); ESLint loads the separate TypeScript 6 API package (`typescript` in `package.json` is aliased to `@typescript/typescript6`), following Microsoft's recommended setup. Key options:

```json
{
  "strict": true,
  "noImplicitAny": true,
  "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true,
  "noImplicitReturns": true,
  "noImplicitOverride": true
}
```

Type check command:

```bash
pnpm typecheck
```

Zero errors required. Avoid `any`, `@ts-ignore` and non-null assertions (`!`); the pull request checklist asks reviewers to confirm none were introduced.

---

## VS Code Integration

Recommended extensions (`.vscode/extensions.json`):

- `dbaeumer.vscode-eslint`
- `oxc.oxc-vscode`
- `stylelint.vscode-stylelint`
- `dsznajder.es7-react-js-snippets`

`.vscode/settings.json` sets oxfmt as the formatter with format-on-save, applies oxc, ESLint and Stylelint fixes on explicit save, updates imports when files move and enables the Deno extension for `supabase/functions`.

---

## Troubleshooting

**Husky hooks not running:**

```bash
# Reinstall Husky
pnpm prepare
```

**ESLint cache stale:**

```bash
rm -rf node_modules/.cache && pnpm lint
```

**Commit blocked by commitlint:**

```bash
# Test your message before committing
echo "feat: your description" | pnpm exec commitlint
```

---

_Last updated: December 2026_
