import { t } from '@/lib/language/translate';
import { StatusBadge } from '@/modules/history/components/StatusBadge';
import type { PositionInfo } from '@/modules/history/store/historyMetaCore';
import styles from '@/views/history/styles/history-card.module.scss';

import type { FENHistoryEntry } from './historyCardTypes';

const MAX_VISIBLE_TAGS = 3;

interface Props {
  entry: FENHistoryEntry;
  kind: PositionInfo['kind'];
  showStatus: boolean;
  isDraft: boolean;
  onEdit: (id: number) => void;
}

export function CardBadges({
  entry,
  kind,
  showStatus,
  isDraft,
  onEdit
}: Props) {
  const tags = entry.tags ?? [];
  return (
    <div className={styles.badges}>
      {showStatus && entry.lastActiveAt !== undefined && (
        <StatusBadge lastActiveAt={entry.lastActiveAt} />
      )}
      {kind !== 'standard' && <span className={styles.kind}>{kind}</span>}
      {(entry.conflicts?.length ?? 0) > 0 && (
        <button
          type="button"
          onClick={() => onEdit(entry.id)}
          className={styles.conflict}
        >
          {t('Conflict')}
        </button>
      )}
      {isDraft && <span className={styles.draft}>{t('Draft')}</span>}
      {tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
        <span key={tag} className={styles.tag}>
          {tag}
        </span>
      ))}
      {tags.length > MAX_VISIBLE_TAGS && (
        <span className={styles.moreTags}>
          +{tags.length - MAX_VISIBLE_TAGS}
        </span>
      )}
    </div>
  );
}
