import { inlinePieceImages } from './snapshotPieces';

const RAW_TEXT_PARENTS = new Set(['TEXTAREA', 'SCRIPT', 'STYLE', 'TITLE']);
const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'number',
  'range',
  'color'
]);

function persistFieldState(source: Element, target: Element) {
  if (source instanceof HTMLTextAreaElement) {
    target.textContent = source.value;
  } else if (source instanceof HTMLSelectElement) {
    target.querySelectorAll('option').forEach((option, index) => {
      option.toggleAttribute('selected', source.options[index]?.selected);
    });
  } else if (source instanceof HTMLInputElement) {
    if (source.type === 'checkbox' || source.type === 'radio') {
      target.toggleAttribute('checked', source.checked);
    } else if (TEXT_INPUT_TYPES.has(source.type)) {
      target.setAttribute('value', source.value);
    }
  }
}

function canvasDataUrl(canvas: HTMLCanvasElement): string | null {
  try {
    return canvas.toDataURL();
  } catch {
    return null;
  }
}

function persistVisibleCanvases(root: HTMLElement, clone: HTMLElement) {
  const sources = root.querySelectorAll('canvas');
  clone.querySelectorAll('canvas').forEach((canvas, index) => {
    const source = sources[index];
    if (!source?.width || !source.height) return;
    const { top, bottom } = source.getBoundingClientRect();
    if (bottom < 0 || top > window.innerHeight) return;
    const url = canvasDataUrl(source);
    if (url) canvas.style.background = `url("${url}") center / 100% 100%`;
  });
}

function preserveTextBoundaries(clone: HTMLElement) {
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  const boundaries: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (
      node.nextSibling?.nodeType === Node.TEXT_NODE &&
      !RAW_TEXT_PARENTS.has(node.parentElement?.tagName ?? '')
    )
      boundaries.push(node as Text);
  }
  for (const text of boundaries) text.after(document.createComment(''));
}

export function serialize(root: HTMLElement) {
  const clone = root.cloneNode(true) as HTMLElement;
  // A reload restores positions, never a dialog or an interrupted movement.
  clone
    .querySelectorAll('[data-overlay], [data-move-animation]')
    .forEach((layer) => layer.remove());
  clone
    .querySelectorAll('[data-animating]')
    .forEach((board) => board.setAttribute('data-animating', 'false'));
  clone
    .querySelectorAll('[data-analysis-entering]')
    .forEach((panel) => panel.removeAttribute('data-analysis-entering'));
  clone
    .querySelectorAll(
      '[data-analysis-closing="true"], [data-analysis-panel][data-closing="true"]'
    )
    .forEach((element) => {
      element.removeAttribute('data-analysis-closing');
      element.removeAttribute('data-closing');
    });
  const pieces = inlinePieceImages(clone);
  persistVisibleCanvases(root, clone);
  const fields = root.querySelectorAll('input, textarea, select');
  clone.querySelectorAll('input, textarea, select').forEach((field, index) => {
    const source = fields[index];
    if (source) persistFieldState(source, field);
  });
  clone
    .querySelectorAll('[role="region"][aria-live], [data-board-style-content]')
    .forEach((region) => region.replaceChildren());
  preserveTextBoundaries(clone);
  return { html: clone.innerHTML, pieces };
}
