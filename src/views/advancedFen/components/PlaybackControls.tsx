import type React from 'react';
import { memo } from 'react';

import { ChevronLeft, ChevronRight, Pause, Play } from '@/assets/icons';
import styles from '@/views/advancedFen/styles/playback-controls.module.scss';

interface PlaybackControlsProps {
  isPlaying: boolean;
  interval: number;
  showIntervalMenu: boolean;
  intervalOptions: number[];
  currentIndex: number;
  totalCount: number;
  onTogglePlay: () => void;
  onSetInterval: (interval: number) => void;
  onToggleIntervalMenu: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export const PlaybackControls = memo(function PlaybackControls({
  isPlaying,
  interval,
  showIntervalMenu,
  intervalOptions,
  currentIndex,
  totalCount,
  onTogglePlay,
  onSetInterval,
  onToggleIntervalMenu,
  onPrevious,
  onNext
}: PlaybackControlsProps): React.JSX.Element {
  return (
    <div className={styles['bar']}>
      <div className={styles['counter']}>
        <span className={styles['counterText']}>
          {currentIndex + 1} <span className={styles['counterSlash']}>/</span>{' '}
          {totalCount}
        </span>
      </div>

      <div className={styles['transport']}>
        <button
          type="button"
          onClick={onPrevious}
          disabled={totalCount <= 1}
          className={styles['stepButton']}
          aria-label="Previous"
        >
          <ChevronLeft className={styles['stepIcon']} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          className={styles['playButton']}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause
              className={styles['playIcon']}
              aria-hidden="true"
              strokeWidth={3}
            />
          ) : (
            <Play className={styles['resumeIcon']} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={totalCount <= 1}
          className={styles['stepButton']}
          aria-label="Next"
        >
          <ChevronRight className={styles['stepIcon']} aria-hidden="true" />
        </button>
      </div>

      <div className={styles['interval']}>
        <button
          type="button"
          onClick={onToggleIntervalMenu}
          aria-haspopup="menu"
          aria-expanded={showIntervalMenu}
          aria-label={`Playback interval: ${interval} seconds`}
          className={styles['intervalToggle']}
        >
          {interval}s
        </button>
        {showIntervalMenu && (
          <div role="menu" className={styles['intervalMenu']}>
            {intervalOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                role="menuitemradio"
                aria-checked={opt === interval}
                onClick={() => onSetInterval(opt)}
                className={styles['intervalOption']}
              >
                {opt}s
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

PlaybackControls.displayName = 'PlaybackControls';
