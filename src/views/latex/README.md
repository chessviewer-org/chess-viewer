# LaTeX Studio UI

All page-owned styles use SCSS modules. JSX contains semantic module classes,
ARIA states and dynamic measurements.
The app's `page-container` class remains the shared page-width and modal-scroll
contract, defined in the global application stylesheet.

## Structure

```text
LatexPage.tsx                    Route state and workflow orchestration
components/
  DiagramEditor/                Selected diagram, toolbar and detail sections
  DiagramNavigator/             Print order, filtering and bulk import
  ExportCard/                   Downloads, statistics and compiler commands
  PaperBoard/                   Measured vector preview and coordinates
  PreviewPanel/                 To-scale sheet, printed cards and source renderer
  ProjectBar/                   Page header with open, save, undo and new project
  SettingsPanel/                Document/layout controls and option definitions
  controls/                     Mark, range and pager controls (sections, fields and
                                segmented controls live in src/shared/ui/form/)
hooks/                          Project state and persistence
utils/                          Parsing, caption layout and export rules
styles/
  _controls.scss                Shared page control/panel recipes
  latex-page.module.scss        Route and tab-panel layout
```

Each component owns its `styles/` directory. Larger stylesheets compose partials
by concern; module declarations provide typed class names. Components import
their actual control owner directly. Removed utility helpers and former flat
component files have no compatibility exports.

## Style ownership

- Application surfaces, text, borders, accents and fonts consume the existing
  tokens from `src/styles/themes/`. Global theme/analysis tokens are not
  redefined here.
- The paper preview owns its fixed white page and print-ink colors in
  `PreviewPanel/styles/_paper.scss`; this remains paper in both app themes.
- `previewSheet` in `utils/layoutFit.ts` gives the sheet its paper, margin, board
  and font sizes in millimetres; the paper styles scale them to the panel width.
- Runtime board dimensions, coordinate font sizes, source line-number width and
  preview column counts remain dynamic values. Static presentation stays in SCSS.
- The print-order list owns its bounded scrolling. Document forms and the selected
  diagram keep natural page height. Responsive switching preserves mobile Back.
- Caption style uses the platform-owned native select popup. Text fields, status
  messages, focus states and disabled controls use the page's existing semantics.
- The FEN input shared with Standard/Fairy Chess is styled in
  `src/components/features/Fen/styles/`, with toolbar, input and action partials.
  Shared app primitives, including PageHeader, SectionTabs, Switch,
  notifications and dialogs, keep their canonical owners in `src/shared/ui/`.

Refactoring styles must preserve FEN validation, project storage, game/problem
metadata, print order, export source and vector rendering. Check all three tabs,
mobile/desktop layouts, import errors, pagination and keyboard tab navigation.
