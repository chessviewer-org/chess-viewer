# Code Structure

Every module in ChessViewer has the same shape. `pnpm new` creates that shape, and `pnpm lint` and `pnpm test` fail when a file leaves it.

---

## Create a Module

```bash
pnpm new component src/modules/foo/FooBar
pnpm new hook src/modules/foo/hooks/useFooBar
pnpm new util src/lib/utils/fooBar
pnpm new page src/views/foo/FooPage
pnpm new test ui/fooBar
```

The generator refuses paths outside `src/`, names that break the rules below and files that already exist. A new test starts with `assert.fail`, so it stays red until it asserts a real result. A new page also needs its route in `src/app/routes/pages.ts`.

Templates live in `scripts/templates/`.

---

## Rules Checked Automatically

`scripts/check-structure.ts` runs in `pnpm lint`. The rules are in `scripts/structure-rules.ts` and are tested in `tests/tooling/structure.test.ts`. The storage modules that must see a failure themselves are listed there as `RAW_STORAGE`.

| Rule              | Requirement                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| `hook-folder`     | A `useX` file is inside a `hooks/` folder                                                               |
| `hook-export`     | A `useX` file exports at least one `use*` function                                                      |
| `named-export`    | Default exports exist only in route pages (`src/views/<view>/*Page.tsx`)                                |
| `layer-folder`    | Every top-level folder in `src/` is a layer                                                             |
| `layer-import`    | An import never points to a higher layer (`lib` < `ui` < `modules` < `views` < `app`)                   |
| `view-isolation`  | A view never imports another view                                                                       |
| `style-folder`    | A `*.module.scss` file is inside a `styles/` folder                                                     |
| `style-types`     | A `*.module.scss` file has a `*.module.scss.d.ts` file next to it                                       |
| `file-name`       | Code is camelCase or PascalCase, SCSS is kebab-case, tests are camelCase                                |
| `file-name`       | A PascalCase `.ts` file declares a class                                                                |
| `file-name`       | Acronyms are words (`FenField`), and a component file has its component's name                          |
| `component-style` | A component is `function Name()` or `memo(function Name() {})`, with its props in `interface NameProps` |
| `component-style` | React names are imported, exports sit on the declaration, optional classes use `classNames()`           |
| `browser-storage` | Storage goes through `localStore` or `tabStore` (`src/lib/platform/browserStorage.ts`)                  |
| `comment`         | Code has no comments, except the visitor count notice                                                   |

A context provider and its hook are separate files: `XProvider.tsx` exports only the component, `hooks/useX.ts` owns the context and the hook. This keeps hot reload working.

`tests/app/styles.test.ts` also checks that each declaration lists exactly the classes its module defines.

---

## Folder Shape

```
Feature/
├── Feature.tsx           # PascalCase component with a named export
├── hooks/useFeature.ts   # State and effects
├── utils/featureModel.ts # Pure logic without Preact
└── styles/feature.module.scss
    styles/feature.module.scss.d.ts
```

Imports use `./` inside a folder and `@/` everywhere else. ESLint rejects `..` segments.

---

## File Shape

Keep this order inside a module:

1. Imports, sorted automatically
2. Types and interfaces
3. Constants
4. Private helpers
5. Exports

Top-level functions with a body are `function` declarations; arrows are for single expressions and callbacks. This point and the order above are conventions for review; the tools do not check them.

---

## Tests

| Path                          | Purpose                                     |
| ----------------------------- | ------------------------------------------- |
| `tests/<area>/<name>.test.ts` | One suite per behavior                      |
| `tests/support/dom.ts`        | `renderHook`, `renderHookWithin`, `actSync` |
| `tests/support/globals.ts`    | `stubGlobal`, `memoryStorage`, `deferred`   |
| `tests/support/<suite>Env.ts` | Browser fakes used by one suite             |

Test files use static imports. Application modules must load in Node without browser globals, and `.scss` imports resolve to a stub in the test loader.
