import { useLayoutEffect, useRef } from 'react';

import styles from '@/components/interactions/Editor/styles/chess-editor.module.scss';

export function BoardCoordinates({ flipped }: { flipped: boolean }) {
  const filesRef = useRef<HTMLDivElement>(null);
  const ranks = flipped
    ? ['1', '2', '3', '4', '5', '6', '7', '8']
    : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const files = flipped
    ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
    : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  useLayoutEffect(() => {
    const container = filesRef.current!;
    const label = container.firstElementChild!;
    let active = true;
    const align = () => {
      if (!active) return;
      const range = document.createRange();
      range.selectNodeContents(label);
      // A font's text bounds can extend above a line-height:1 line box.
      // Compensate that measured overhang so both coordinate edges share one gap.
      const overhang =
        label.getBoundingClientRect().top - range.getBoundingClientRect().top;
      container.style.setProperty(
        '--coordinate-text-overhang',
        `${overhang}px`
      );
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(container.parentElement!);
    void document.fonts.ready.then(align);
    document.fonts.addEventListener('loadingdone', align);
    return () => {
      active = false;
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
