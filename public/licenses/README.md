# Third-party notices

ChessViewer application code is licensed under the GNU Affero General Public
License, version 3 only (`AGPL-3.0-only`, see `LICENSE` in the repository root). The material below
is distributed with the application under its own terms. Each entry names the
files served from this site, the terms that apply and where the notice and
corresponding source are kept.

## Bundled material

| Material                                   | Served files                   | Terms                                                                 | Notice and source                                                                                                                                                           |
| ------------------------------------------ | ------------------------------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popeye 4.103 WebAssembly engine            | `/wasm/popeye/py.*`            | Popeye distribution terms                                             | [Notice](popeye/NOTICE.txt), [complete upstream source](popeye/popeye-4.103-source.tar.gz), [ChessViewer patches and build recipe](popeye/popeye-4.103-build-inputs.tar.gz) |
| Emscripten runtime (Popeye build)          | `/wasm/popeye/py.mjs`          | MIT or University of Illinois/NCSA                                    | [License](popeye/EMSCRIPTEN-LICENSE.txt)                                                                                                                                    |
| Stockfish.js 18 and 19 WebAssembly engines | `/wasm/stockfish/*`            | GPL-3.0; embedded networks CC0                                        | [Notice with hashes and source tags](stockfish/NOTICE.txt), [license](stockfish/Copying.txt)                                                                                |
| Figurine notation font                     | Analysis stylesheet (embedded) | GPL-2.0-or-later as recorded by Lichess; Noto Sans portion Apache-2.0 | [Provenance notice](notation/NOTICE.txt), [FontForge source](notation/notation.sfd)                                                                                         |
| Inter font                                 | `/fonts/inter/*`               | SIL Open Font License 1.1                                             | [License](inter/LICENSE.txt), [upstream](https://github.com/rsms/inter)                                                                                                     |
| Chess-art piece sets (fantasy, spatial)    | `/piece/`, `/fairypiece/`      | MIT                                                                   | [License](chess-art/LICENSE.txt), [upstream](https://github.com/maurimo/chess-art)                                                                                          |
| Other chess piece sets                     | `/piece/`, `/fairypiece/`      | Per set: GPL-2.0+, AGPL-3.0+, CC BY 4.0, CC BY-NC-SA 4.0 or freeware  | [Author and terms by set](../piece/ATTRIBUTION.md)                                                                                                                          |
| Lucide icon paths                          | Application bundle             | ISC, with MIT for icons derived from Feather                          | [License](lucide/LICENSE.txt), [upstream](https://github.com/lucide-icons/lucide)                                                                                           |
| Browser runtime packages                   | Application bundle             | AGPL-3.0-only, MIT or Unlicense                                       | [Notices by package](dependencies/README.md)                                                                                                                                |

## License texts

Full texts shared by several entries:

- [GNU General Public License, version 2](texts/GPL-2.0.txt)
- [GNU General Public License, version 3](texts/GPL-3.0.txt)
- [Apache License, version 2.0](texts/Apache-2.0.txt)
- [Creative Commons Attribution 4.0 International](texts/CC-BY-4.0.txt)
- [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](texts/CC-BY-NC-SA-4.0.txt)

## Notes on terms

- ChessViewer is a non-commercial project and its own code is
  `AGPL-3.0-only`. Ten piece sets are
  licensed CC BY-NC-SA 4.0; anyone reusing them elsewhere must keep to its
  non-commercial and share-alike terms. The
  [attribution index](../piece/ATTRIBUTION.md) lists which sets these are.
- `companion` and `leipzig`, and the figurine glyphs of the notation font, come
  from fonts their authors released as freeware without a standard license
  text. No permission beyond that description is claimed.
- Generated fairy pieces in `/fairypiece/` are rotations and neutral
  combinations of the source artwork and keep the terms of their source set.

Development tools listed under `devDependencies` in `package.json` are not
included in the browser bundle. Their notices remain in the installed packages
and upstream repositories.
