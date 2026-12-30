import { type ElementType, memo } from 'react';

import { ArrowUpRight, Loader2, Search } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type { ProviderState } from '@/modules/editor/hooks/useDatabaseSearch';
import styles from '@/modules/editor/styles/database-search.module.scss';
import { classNames } from '@/ui/classNames';

interface SearchActionButtonProps {
  state: ProviderState;
}

const SearchActionButton = memo(function SearchActionButton({
  state
}: SearchActionButtonProps) {
  const { status, url } = state;

  if (status === 'found' && url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.resultAction}
        aria-label={t('Open {name} result in a new tab', { name: state.label })}
      >
        <span>{t('Open')}</span>
        <ArrowUpRight className={styles.actionIcon} strokeWidth={2.5} />
      </a>
    );
  }

  const searching = status === 'searching';
  const label =
    status === 'notfound'
      ? t('No match')
      : status === 'error'
        ? t('Retry')
        : searching
          ? t('Searching…')
          : t('Search');

  return (
    <button
      type="button"
      onClick={state.search}
      disabled={searching}
      className={styles.searchAction}
      data-state={status}
      aria-label={`${label} ${state.label}`}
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

interface ProviderRowProps {
  state: ProviderState;
  Icon: ElementType;
}

export const ProviderRow = memo(function ProviderRow({
  state,
  Icon
}: ProviderRowProps) {
  const found = state.status === 'found';
  return (
    <div className={styles.providerRow}>
      <div className={styles.providerMeta}>
        <Icon
          className={classNames(styles.providerIcon, found && styles.found)}
          strokeWidth={found ? 2.5 : 2}
          aria-hidden="true"
        />
        <span
          className={classNames(styles.providerLabel, found && styles.found)}
        >
          {state.label}
        </span>
      </div>
      <SearchActionButton state={state} />
    </div>
  );
});
