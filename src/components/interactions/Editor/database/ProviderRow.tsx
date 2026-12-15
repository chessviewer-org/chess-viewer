import { memo } from 'react';

import { ArrowUpRight, Loader2, Search } from '@/assets/icons';
import styles from '@/components/interactions/Editor/styles/database-search.module.scss';
import type { ProviderState } from '@/shared/hooks/useDatabaseSearch';

const SearchActionButton = memo(function SearchActionButton({
  state
}: {
  state: ProviderState;
}) {
  const { status, url } = state;

  if (status === 'found' && url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.resultAction}
        aria-label={`Open ${state.label} result in a new tab`}
      >
        <span>Open</span>
        <ArrowUpRight className={styles.actionIcon} strokeWidth={2.5} />
      </a>
    );
  }

  const searching = status === 'searching';
  const label =
    status === 'notfound'
      ? 'No match'
      : status === 'error'
        ? 'Retry'
        : searching
          ? 'Searching…'
          : 'Search';

  return (
    <button
      type="button"
      onClick={state.search}
      disabled={searching}
      className={styles.searchAction}
      data-state={status}
      aria-label={`Search ${state.label}`}
    >
      {searching ? (
        <Loader2
          className={`${styles.actionIcon} ${styles.loadingIcon}`}
          strokeWidth={2.5}
        />
      ) : (
        <Search className={styles.actionIcon} strokeWidth={2.5} />
      )}
      <span>{label}</span>
    </button>
  );
});

export const ProviderRow = memo(function ProviderRow({
  state,
  Icon
}: {
  state: ProviderState;
  Icon: React.ElementType;
}) {
  const found = state.status === 'found';
  return (
    <div className={styles.providerRow}>
      <div className={styles.providerMeta}>
        <Icon
          className={`${styles.providerIcon} ${found ? styles.found : ''}`}
          strokeWidth={found ? 2.5 : 2}
          aria-hidden="true"
        />
        <span
          className={`${styles.providerLabel} ${found ? styles.found : ''}`}
        >
          {state.label}
        </span>
      </div>
      <SearchActionButton state={state} />
    </div>
  );
});
