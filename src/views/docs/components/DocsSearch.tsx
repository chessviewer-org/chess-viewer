import { type KeyboardEvent, useMemo, useRef, useState } from 'react';

import { Search, X } from '@/assets/icons';
import { fillText } from '@/lib/utils/richText';
import { Link } from '@/ui/Link';
import { handbook } from '@/views/docs/handbook';
import {
  type DocChapter,
  handbookIndex,
  searchHandbook
} from '@/views/docs/utils/searchHandbook';

import styles from './styles/docs-search.module.scss';

interface DocsSearchProps {
  chapters: readonly DocChapter[];
}

export function DocsSearch({ chapters }: DocsSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const index = useMemo(() => handbookIndex(chapters), [chapters]);
  const results = useMemo(() => searchHandbook(index, query), [index, query]);
  const text = handbook.read().page.search;
  const expanded = open && !!query.trim();

  function clear() {
    setQuery('');
    input.current?.focus();
  }

  function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || !expanded || event.nativeEvent.isComposing)
      return;
    input.current?.focus();
    setOpen(false);
  }

  return (
    <div className={styles.search} role="search" aria-label={text.region}>
      <div className={styles.field}>
        <Search aria-hidden="true" />
        <input
          ref={input}
          type="text"
          inputMode="search"
          aria-label={text.field}
          placeholder={text.hint}
          autoComplete="off"
          spellCheck="false"
          value={query}
          onFocus={() => setOpen(true)}
          onKeyDown={closeOnEscape}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setOpen(true);
          }}
        />
        {query && (
          <button
            aria-label={text.clear}
            type="button"
            onClick={clear}
            onKeyDown={closeOnEscape}
          >
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      {expanded && (
        <div className={styles.results}>
          <p role="status" className={styles.status}>
            {results.length === 0
              ? text.none
              : fillText(text.matches, { count: results.length })}
          </p>
          {results.length > 0 && (
            <ul className={styles.resultList}>
              {results.map(({ href, topicId, title, chapter }) => (
                <li key={href + topicId}>
                  <Link
                    href={href}
                    state={{ docsTopic: topicId }}
                    className={styles.resultLink}
                    onKeyDown={closeOnEscape}
                    onClick={() => {
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    <strong>{title}</strong>
                    {chapter && <small>{chapter}</small>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
