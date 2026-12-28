import { t } from '@/lib/language/translate';
import {
  MAX_TAG_LENGTH,
  normalizeTags
} from '@/modules/history/store/historyMetaCore';
import styles from '@/modules/history/styles/history-entry-editor.module.scss';
import uiStyles from '@/ui/styles/ui.module.scss';

const MAX_SUGGESTIONS = 8;

interface Props {
  tags: string[];
  knownTags: string[];
  draft: string;
  onDraftChange: (draft: string) => void;
  onTagsChange: (tags: string[]) => void;
}

export function TagEditor({
  tags,
  knownTags,
  draft,
  onDraftChange,
  onTagsChange
}: Props) {
  const addTags = (raw: string) => {
    onTagsChange(normalizeTags([...tags, ...raw.split(',')]));
    onDraftChange('');
  };
  const suggestions = knownTags
    .filter(
      (tag) => !tags.some((value) => value.toLowerCase() === tag.toLowerCase())
    )
    .slice(0, MAX_SUGGESTIONS);

  return (
    <div className={styles.group}>
      <span className={styles.label}>{t('Tags')}</span>
      <div className={styles.chips}>
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTagsChange(tags.filter((value) => value !== tag))}
            aria-label={t('Remove tag {tag}', { tag })}
            className={styles.tag}
          >
            {tag} ×
          </button>
        ))}
      </div>
      <input
        type="text"
        value={draft}
        maxLength={MAX_TAG_LENGTH}
        placeholder={t('Add a tag and press Enter')}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ',') return;
          event.preventDefault();
          addTags(draft);
        }}
        className={uiStyles.inputBase}
      />
      {suggestions.length > 0 && (
        <div className={styles.suggestions}>
          {suggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => addTags(tag)}
              className={styles.suggestion}
            >
              + {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
