# Analysis behavior

The board and app design belong to the editor. This module adapts Lila's local
analysis behavior to Preact and the two existing WASM engines.

- `tree/model.ts`: exact position snapshots, move notes and sibling order.
- `tree/operations.ts`: add/deduplicate moves, play a PV prefix, promote and prune.
- `tree/limit.ts`: caps the saved tree; oldest side lines go first, then the start.
- `tree/navigation.ts`: analysis controls; separate from editor undo/redo.
- `tree/presentation.ts` and `tree/view/`: main columns with inline side lines.
- `session/controller.ts`: position/configuration-scoped evaluations and lifecycle.
- `session/stockfish.ts`, `session/popeye.ts`: real engine adapters and output policy.
- `session/useEngineSession.ts`: mounting, power, cancellation, debounce and retry.
- `preview/lines.ts`: live candidate addresses and verified native prefixes.
- `preview/SolutionRows.tsx`, `MiniBoard.tsx`: hover, selection and vector preview.
- `components/`: engine-specific settings/metadata and shared panel chrome.
- `hooks/`: Popeye legal-move choices and engine start errors.
- `styles/`: SCSS modules; behavioral fixes do not redesign the editor.

The worker clients reject output from obsolete searches; the session accepts
updates only while a request is active. Closing or powering off suspends work,
not its cached evaluation. Stockfish is unloaded after a minute without use and
starts again on the next search. PV clicks add only played plies. Siblings preserve
the main line until explicitly promoted, including all ancestors when making a
nested variation the main line. Unknown diagram positions never inherit another
position's PV. Free nonstandard edits remain unnumbered and preserve the turn.
