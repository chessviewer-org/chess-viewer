import { useLayoutEffect, useRef } from 'react';

import styles from '@/modules/editor/styles/chess-editor.module.scss';

interface BoardCoordinatesProps {
  flipped: boolean;
}

export function BoardCoordinates({ flipped }: BoardCoordinatesProps) {
  const filesRef = useRef<HTMLDivElement>(null);
  const ranks = flipped
    ? ['1', '2', '3', '4', '5', '6', '7', '8']
    : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const files = flipped
    ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
    : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  useLayoutEffect(() => {
    const container = filesRef.current;
    const label = container?.firstElementChild;
    const frame = container?.parentElement;
    if (!label || !frame) return undefined;
    const align = () => {
      const range = document.createRange();
      range.selectNodeContents(label);
      const overhang =
        label.getBoundingClientRect().top - range.getBoundingClientRect().top;
      container.style.setProperty(
        '--coordinate-text-overhang',
        `${overhang}px`
      );
    };
    const observer = new ResizeObserver(align);
    observer.observe(frame);
    document.fonts.addEventListener('loadingdone', align);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', align);
    };
  }, []);

  return (
    <>
      <div className={styles.editorRanks}>
        {ranks.map((rank) => (
          <div
            key={rank}
            className={`${styles.editorCoord} ${styles.editorRank}`}
          >
            {rank}
          </div>
        ))}
      </div>
      <div ref={filesRef} className={styles.editorFiles}>
        {files.map((file) => (
          <div
            key={file}
            className={`${styles.editorCoord} ${styles.editorFile}`}
          >
            {file}
          </div>
        ))}
      </div>
    </>
  );
}
