import { memo, useCallback } from 'react';

import { Search } from '@/assets/icons';
import { t, tLabels } from '@/lib/language/translate';
import styles from '@/modules/history/styles/history-filters.module.scss';
import { CustomSelect } from '@/ui/CustomSelect';
import { DatePicker } from '@/ui/DatePicker/DatePicker';
import uiStyles from '@/ui/styles/ui.module.scss';

import {
  KIND_OPTIONS,
  SORT_OPTIONS,
  SOURCE_OPTIONS,
  STATUS_OPTIONS
} from './filterOptions';

export interface HistoryFilterState {
  fenSearch?: string | undefined;
  status?: string | undefined;
  source?: string | undefined;
  kind?: string | undefined;
  tag?: string | undefined;
  sort?: string | undefined;
  favoritesOnly?: boolean | undefined;
  dateFrom?: number | undefined;
  dateTo?: number | undefined;
}

interface HistoryFiltersProps {
  filters: HistoryFilterState;
  onFiltersChange: (filters: HistoryFilterState) => void;
  showStatus: boolean;
  tags: string[];
}

export const HistoryFilters = memo(function HistoryFilters({
  filters,
  onFiltersChange,
  showStatus,
  tags
}: HistoryFiltersProps) {
  const patch = useCallback(
    (changes: Partial<HistoryFilterState>) =>
      onFiltersChange({ ...filters, ...changes }),
    [filters, onFiltersChange]
  );
  const orUndefined = (value: string) => value || undefined;

  const tagOptions = [
    { value: '', label: t('All Tags') },
    ...tags.map((tag) => ({ value: tag, label: tag }))
  ];

  return (
    <div className={styles.filters}>
      <div className={styles.selects}>
        {showStatus && (
          <div className={styles.selectWide}>
            <CustomSelect
              value={filters.status ?? ''}
              onChange={(value) => patch({ status: orUndefined(value) })}
              options={tLabels(STATUS_OPTIONS)}
              placeholder={t('Status')}
              ariaLabel={t('Filter by status')}
            />
          </div>
        )}

        <div className={styles.selectNarrow}>
          <CustomSelect
            value={filters.kind ?? ''}
            onChange={(value) => patch({ kind: orUndefined(value) })}
            options={tLabels(KIND_OPTIONS)}
            placeholder={t('Type')}
            ariaLabel={t('Filter by type')}
          />
        </div>

        <div className={styles.selectNarrow}>
          <CustomSelect
            value={filters.tag ?? ''}
            onChange={(value) => patch({ tag: orUndefined(value) })}
            options={tagOptions}
            placeholder={t('Tag')}
            ariaLabel={t('Filter by tag')}
          />
        </div>

        <div className={styles.selectWide}>
          <CustomSelect
            value={filters.sort ?? 'recent'}
            onChange={(value) =>
              patch({ sort: value === 'recent' ? undefined : value })
            }
            options={tLabels(SORT_OPTIONS)}
            placeholder={t('Sort')}
            ariaLabel={t('Sort order')}
          />
        </div>

        <CustomSelect
          value={filters.source ?? ''}
          onChange={(value) => patch({ source: orUndefined(value) })}
          options={tLabels(SOURCE_OPTIONS)}
          placeholder={t('Source')}
          ariaLabel={t('Filter by source')}
        />

        <DatePicker
          value={filters.dateFrom}
          onChange={(dateFrom) => patch({ dateFrom })}
          placeholder={t('From')}
          label=""
          align="right"
        />

        <DatePicker
          value={filters.dateTo}
          onChange={(dateTo) => patch({ dateTo })}
          placeholder={t('To')}
          label=""
          align="right"
        />
      </div>

      <div className={styles.search}>
        <Search className={styles.searchIcon} aria-hidden="true" />
        <input
          type="text"
          aria-label={t('Search history')}
          placeholder={t('Search FEN, title, notes, tags...')}
          value={filters.fenSearch ?? ''}
          onChange={(e) => patch({ fenSearch: orUndefined(e.target.value) })}
          className={uiStyles.inputSearch}
        />
      </div>
    </div>
  );
});

HistoryFilters.displayName = 'HistoryFilters';
