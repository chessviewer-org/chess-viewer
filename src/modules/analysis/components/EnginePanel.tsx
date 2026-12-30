import {
  type CSSProperties,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { Settings } from '@/assets/icons';
import type { BoardArrow } from '@/lib/engines/core/arrows';
import { useOutsideClick } from '@/lib/hooks/useDom';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import {
  MoveHistory,
  type MoveHistoryProps
} from '@/modules/analysis/tree/view/MoveHistory';
import { Checkbox } from '@/ui/Checkbox';
import { classNames } from '@/ui/classNames';
import { Switch } from '@/ui/Switch';

interface Props {
  active: boolean;
  busy: boolean;
  id: string;
  onClose: () => void;
  closing: boolean;
  entering: boolean;
  arrows: readonly BoardArrow[];
  onArrows: (arrows: readonly BoardArrow[]) => void;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  progress: number | undefined;
  score: string;
  scoreLabel: string;
  scoreTitle: string;
  name: string;
  shortName: string;
  badge: string;
  status: string;
  actions?: ReactNode;
  settings: ReactNode;
  rulesEnabled: boolean;
  onRulesChange: (enabled: boolean) => void;
  history: Omit<MoveHistoryProps, 'active' | 'evaluation'>;
  evaluation?: string | undefined;
  lineCount: number;
  children: ReactNode;
}

export function EnginePanel({
  active,
  busy,
  id,
  onClose,
  closing,
  entering,
  arrows,
  onArrows,
  enabled,
  onEnabledChange,
  progress,
  score,
  scoreLabel,
  scoreTitle,
  name,
  shortName,
  badge,
  status,
  actions,
  settings,
  rulesEnabled,
  onRulesChange,
  history,
  evaluation,
  lineCount,
  children
}: Props) {
  const settingsId = useId();
  const engineRef = useRef<HTMLDivElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useLayoutEffect(() => {
    onArrows(active ? arrows : []);
  }, [active, arrows, onArrows]);

  useLayoutEffect(() => () => onArrows([]), [onArrows]);

  if (!active && settingsOpen) setSettingsOpen(false);

  useOutsideClick(
    engineRef,
    (event) => {
      setSettingsOpen(false);
      if (event instanceof KeyboardEvent) {
        event.preventDefault();
        event.stopPropagation();
        settingsButton.current?.focus();
      }
    },
    active && settingsOpen
  );

  return (
    <section
      id={id}
      hidden={!active}
      aria-busy={active && busy}
      aria-label={t('Computer analysis')}
      className={styles.panel}
      data-analysis-panel=""
      data-closing={closing}
      data-analysis-entering={entering || undefined}
      data-keep-selection=""
      onKeyDownCapture={(event) => {
        if (event.key !== 'Escape') return;
        if (
          event.target instanceof HTMLElement &&
          event.target.closest('[role="combobox"][aria-expanded="true"]')
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        if (settingsOpen) {
          setSettingsOpen(false);
          settingsButton.current?.focus();
        } else onClose();
      }}
    >
      <div ref={engineRef} className={styles.engineAnchor}>
        <div className={styles.engine}>
          <div
            className={styles.progress}
            role="progressbar"
            aria-label={t('Search time used')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={
              progress === undefined ? undefined : Math.round(progress)
            }
          >
            <span style={{ width: `${progress ?? 0}%` }} />
          </div>
          <Switch
            checked={enabled}
            onChange={onEnabledChange}
            aria-label={t('Enable analysis')}
          />
          <span
            className={styles.score}
            data-analysis-evaluation=""
            title={scoreTitle}
            aria-label={scoreLabel}
          >
            {score}
          </span>
          <div className={styles.engineName}>
            <strong title={name}>
              <span className={styles.engineFullName}>{name}</span>
              <span className={styles.engineShortName}>{shortName}</span>
              <span className={styles.engineBadge}>{badge}</span>
            </strong>
            <span role="status">{status}</span>
          </div>
          {actions}
          <button
            ref={settingsButton}
            type="button"
            className={classNames(
              styles.iconButton,
              settingsOpen && styles.active
            )}
            aria-label={t('Engine settings')}
            title={t('Engine settings')}
            aria-expanded={settingsOpen}
            aria-controls={settingsId}
            onClick={() => setSettingsOpen((open) => !open)}
          >
            <Settings className={styles.controlIcon} />
          </button>
        </div>
        <div
          id={settingsId}
          className={styles.settingsPopover}
          data-open={settingsOpen}
          aria-hidden={!settingsOpen}
          inert={!settingsOpen}
        >
          <div className={styles.settings} aria-label={t('Engine settings')}>
            {settings}
            <Checkbox
              checked={rulesEnabled}
              onChange={(event) => onRulesChange(event.currentTarget.checked)}
              label={t('Enforce chess rules')}
            />
          </div>
        </div>
      </div>
      <div
        className={styles.results}
        style={{ '--analysis-line-count': lineCount } as CSSProperties}
        data-analysis-results=""
      >
        {children}
      </div>
      <MoveHistory {...history} active={active} evaluation={evaluation} />
    </section>
  );
}
