import { memo, useCallback } from 'react';

import { Search } from '@/assets/icons';
import styles from '@/modules/history/styles/history-filters.module.scss';
import { CustomSelect } from '@/ui/CustomSelect';
import { DatePicker } from '@/ui/DatePicker';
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
  showStatus?: boolean;
  tags?: string[];
}

const NO_TAGS: string[] = [];

export const HistoryFilters = memo(function HistoryFilters({
  filters,
  onFiltersChange,
  showStatus = true,
  tags = NO_TAGS
}: HistoryFiltersProps) {
  const patch = useCallback(
    (changes: Partial<HistoryFilterState>) =>
      onFiltersChange({ ...filters, ...changes }),
    [filters, onFiltersChange]
  );
  const orUndefined = (value: string) => value || undefined;

  const tagOptions = [
    { value: '', label: 'All Tags' },
    ...tags.map((tag) => ({ value: tag, label: tag }))
  ];

  return (
    <div className={styles['filters']}>
      <div className={styles['selects']}>
        {showStatus && (
          <div className={styles['selectWide']}>
            <CustomSelect
              value={filters.status ?? ''}
              onChange={(value) => patch({ status: orUndefined(value) })}
              options={STATUS_OPTIONS}
              placeholder="Status"
              ariaLabel="Filter by status"
            />
          </div>
        )}

        <div className={styles['selectNarrow']}>
          <CustomSelect
            value={filters.kind ?? ''}
            onChange={(value) => patch({ kind: orUndefined(value) })}
            options={KIND_OPTIONS}
            placeholder="Type"
            ariaLabel="Filter by type"
          />
        </div>

        <div className={styles['selectNarrow']}>
          <CustomSelect
            value={filters.tag ?? ''}
            onChange={(value) => patch({ tag: orUndefined(value) })}
            options={tagOptions}
            placeholder="Tag"
            ariaLabel="Filter by tag"
          />
        </div>

        <div className={styles['selectWide']}>
          <CustomSelect
            value={filters.sort ?? 'recent'}
            onChange={(value) =>
              patch({ sort: value === 'recent' ? undefined : value })
            }
            options={SORT_OPTIONS}
            placeholder="Sort"
            ariaLabel="Sort order"
          />
        </div>

        <CustomSelect
          value={filters.source ?? ''}
          onChange={(value) => patch({ source: orUndefined(value) })}
          options={SOURCE_OPTIONS}
          placeholder="Source"
          ariaLabel="Filter by source"
        />

        <DatePicker
          value={filters.dateFrom}
          onChange={(dateFrom) => patch({ dateFrom })}
          placeholder="From"
          label=""
          align="right"
        />

        <DatePicker
          value={filters.dateTo}
          onChange={(dateTo) => patch({ dateTo })}
          placeholder="To"
          label=""
          align="right"
        />
      </div>

      <div className={styles['search']}>
        <Search className={styles['searchIcon']} aria-hidden="true" />
        <input
          type="text"
          aria-label="Search history"
          placeholder="Search FEN, title, notes, tags..."
          value={filters.fenSearch ?? ''}
          onChange={(e) => patch({ fenSearch: orUndefined(e.target.value) })}
          className={uiStyles['inputSearch']}
        />
      </div>
    </div>
  );
});

HistoryFilters.displayName = 'HistoryFilters';
