import { BOARD_THEMES } from '@chessviewer-org/chess-viewer';

export const MAX_NAME_LEN = 10;
export const DEFAULT_LIGHT = BOARD_THEMES['classic']?.light ?? '#f0d9b5';
export const DEFAULT_DARK = BOARD_THEMES['classic']?.dark ?? '#b58863';

export interface ThemePair {
  name: string;
  light: string;
  dark: string;
}

export interface Tile extends ThemePair {
  key: string;
  custom?: number;
}

export interface SaveTarget extends ThemePair {
  id?: number;
}

export const BUILT_IN_TILES: Tile[] = Object.entries(BOARD_THEMES).map(
  ([key, t]) => ({
    key: `b-${key}`,
    name: t.name,
    light: t.light,
    dark: t.dark
  })
);

export function customTile(preset: ThemePair & { id: number }): Tile {
  return {
    key: `c-${preset.id}`,
    name: preset.name,
    light: preset.light,
    dark: preset.dark,
    custom: preset.id
  };
}

export function findDuplicatePair(
  light: string,
  dark: string,
  customPresets: readonly ThemePair[]
): ThemePair | undefined {
  const sameColors = (t: ThemePair) =>
    t.light.toLowerCase() === light.toLowerCase() &&
    t.dark.toLowerCase() === dark.toLowerCase();
  return BUILT_IN_TILES.find(sameColors) ?? customPresets.find(sameColors);
}

export function nextCustomName(customPresets: readonly ThemePair[]): string {
  const used = new Set(customPresets.map((p) => p.name.toLowerCase()));
  let n = customPresets.length + 1;
  while (used.has(`custom ${n}`)) n += 1;
  return `Custom ${n}`.slice(0, MAX_NAME_LEN);
}

export const isSameColors = (tile: ThemePair, light: string, dark: string) =>
  light.toLowerCase() === tile.light.toLowerCase() &&
  dark.toLowerCase() === tile.dark.toLowerCase();
