# Analysis engines

Each directory owns one concern; nothing is shared by copy.

| Path         | Concern                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/`      | Engine-agnostic types (`types.ts`), search limits (`limits.ts`), device defaults (`device.ts`), board arrows (`arrows.ts`) and saved-state validation (`restore.ts`) |
| `popeye/`    | Fairy solver: worker client, legal-move queries and settings                                                                                                         |
| `stockfish/` | Orthodox analysis: UCI client, output parser, models and settings                                                                                                    |

Related locations outside `src/lib/engines/`:

| Path                                          | Concern                                                                                         |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/modules/analysis/`                       | Panel UI shared by both engines: move tree, sessions, previews and styles (see its `README.md`) |
| `problemist/rules`                            | Orthodox move generation, legality, SAN and playback paths                                      |
| `problemist/popeye`                           | Popeye documents, translation, engine input and solution parsing                                |
| `public/wasm/<engine>/`                       | Runtime binaries and workers only                                                               |
| `public/licenses/<engine>/`                   | Licenses, notices, manuals and source offers                                                    |
| `public/licenses/popeye/*build-inputs.tar.gz` | Published patches and build script; extract into a local `native/` workspace                    |

## Rules

`problemist/rules` provides move hints and the orthodox legality checks that Standard
analysis uses. Popeye also uses these checks for orthodox diagrams before
solving. Hints are withheld for conditions that alter movement.

When rules are enabled in Fairy analysis, `popeye/moves.ts` asks the native engine for
all legal one-ply continuations of the displayed position. Conditions and piece
attributes stay in Popeye's input language. Capture/rebirth, swaps and Take & Make
stages come from the native move-effect journal. When multiple continuations match a
destination, the UI asks which complete move to play. Incomplete searches never
authorize a move. The preceding move vector is supplied for SynchronMover rules.

`problemist/rules` also describes the playback paths the board UI animates. The native final
position remains authoritative. Board transformations without a supported journal
animation show their final position directly. Turning rules off restores free diagram
editing.

## Engines

The editor opts into an engine by variant: Popeye on `/fairy-chess`, Stockfish in the
Standard editor. Each loads only its own worker.

Popeye's `S` means knight and `N` means nightrider. Only explicit conversion at the Popeye
input boundary changes a FEN knight `N` to a Popeye knight `S`. Never pass a FEN suffix
(`w - - 0 1`) as part of a Popeye `Forsyth` placement. `problemist/popeye` owns
Popeye document import and export.
