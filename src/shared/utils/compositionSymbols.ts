import {
  COMPOSITION_SYMBOL_TYPES,
  type CompositionSymbolType,
  type FairyColor,
  type FairyRotation
} from '@/shared/constants/fairyPieces';

/** Geometric diagram symbols, without implied walks.
 * https://www.janko.at/Retros/d.htm#Fairy_FEN
 * https://github.com/MuTsunTsai/fen-tool#notation
 */
export function isCompositionSymbol(
  type: string
): type is CompositionSymbolType {
  return COMPOSITION_SYMBOL_TYPES.some((symbol) => symbol === type);
}

/** Triangles and six-point asterisks have visibly different quarter turns. */
export function isTurnSymmetric(type: string): boolean {
  return isCompositionSymbol(type) && type !== 'T' && type !== 'A';
}

const SHAPES: Record<CompositionSymbolType, string> = {
  C: '<circle cx="22.5" cy="22.5" r="11.5"/>',
  X: '<path d="m12 8 10.5 10.5L33 8l4 4-10.5 10.5L37 33l-4 4-10.5-10.5L12 37l-4-4 10.5-10.5L8 12z"/>',
  S: '<rect x="11" y="11" width="23" height="23"/>',
  T: '<path d="m22.5 8 14 26h-28z"/>',
  A: '<polygon points="22.5,6.5 26.5,15.5 36.5,14.5 30.5,22.5 36.5,30.5 26.5,29.5 22.5,38.5 18.5,29.5 8.5,30.5 14.5,22.5 8.5,14.5 18.5,15.5"/>',
  D: '<circle cx="22.5" cy="22.5" r="16"/>'
};

export function compositionSymbolSVG(
  type: CompositionSymbolType,
  color: FairyColor,
  rotation: FairyRotation = 0
): string {
  const fill =
    color === 'n' ? 'url(#symbol-fill)' : color === 'w' ? 'white' : 'black';
  const defs =
    color === 'n'
      ? '<defs><linearGradient id="symbol-fill"><stop offset="50%" stop-color="white"/><stop offset="50%" stop-color="black"/></linearGradient></defs>'
      : '';
  // The white halo and black edge stay legible on either board colour.
  const innerRing =
    type === 'D'
      ? '<circle cx="22.5" cy="22.5" r="11" fill="none" stroke="white" stroke-width="3.5"/><circle cx="22.5" cy="22.5" r="11" fill="none" stroke="black" stroke-width="1.5"/>'
      : '';
  const shape = `<g fill="${fill}" stroke-linejoin="round"><g stroke="white" stroke-width="3.5">${SHAPES[type]}</g><g stroke="black" stroke-width="1.5">${SHAPES[type]}</g>${innerRing}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 45 45">${defs}${rotation ? `<g transform="rotate(${rotation} 22.5 22.5)">${shape}</g>` : shape}</svg>`;
}
