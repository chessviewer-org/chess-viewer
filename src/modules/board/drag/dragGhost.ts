export function createGhost(src: string, size: number, x: number, y: number) {
  const half = size / 2;
  const ghost = document.createElement('div');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.cssText = [
    'position:fixed',
    'top:0',
    'left:0',
    `width:${size}px`,
    `height:${size}px`,
    'pointer-events:none',
    'z-index:9999',
    'will-change:transform',
    'contain:strict',
    `transform:translate3d(${x - half}px,${y - half}px,0)`
  ].join(';');

  const img = document.createElement('img');
  img.src = src;
  img.draggable = false;
  img.style.cssText = [
    'width:100%',
    'height:100%',
    'object-fit:contain',
    'pointer-events:none',
    'user-select:none',
    '-webkit-user-select:none'
  ].join(';');
  ghost.appendChild(img);
  return { ghost, half };
}
