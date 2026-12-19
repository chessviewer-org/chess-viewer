import {
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  useMemo,
  useRef,
  useState
} from 'react';
import { Link } from 'wouter';

import { Search, X } from '@/assets/icons';
import { docHref } from '@/views/docs/utils/docHref';

import type { DocChapter, DocRow } from './DocsParts';
import styles from './styles/docs-search.module.scss';

interface DocsSearchProps {
  chapters: readonly DocChapter[];
}

interface TextProps {
  children?: ReactNode;
  head?: readonly string[];
  rows?: readonly DocRow[];
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (!isValidElement<TextProps>(node)) return '';
  const { children, head = [], rows = [] } = node.props;
  return [
    textOf(children),
    ...head,
    ...rows.flatMap(({ cells }) => cells.map(textOf))
  ].join(' ');
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .trim();

function searchIndex(chapters: readonly DocChapter[]) {
  return chapters.flatMap(({ id, title, intro, topics }) =>
    [{ id: '', title, body: intro }, ...topics].map((topic) => ({
      href: docHref(id),
      topicId: topic.id,
      title: topic.title,
      chapter: topic.id ? title : '',
      heading: normalize(topic.title),
      text: normalize([topic.title, title, textOf(topic.body)].join(' '))
    }))
  );
}

export function DocsSearch({ chapters }: DocsSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const index = useMemo(() => searchIndex(chapters), [chapters]);
  const words = normalize(query).split(' ').filter(Boolean);
  const results =
    words.length > 0
      ? index
          .filter(({ text }) => words.every((word) => text.includes(word)))
          .sort(
            (a, b) =>
              words.filter((word) => b.heading.includes(word)).length -
              words.filter((word) => a.heading.includes(word)).length
          )
      : [];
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
    <div
      className={styles.search}
      role="search"
      aria-label="Search the handbook"
    >
      <div className={styles.field}>
        <Search aria-hidden="true" />
        <input
          ref={input}
          type="text"
          inputMode="search"
          aria-label="Search documentation"
          placeholder="Search the handbook…"
          autoComplete="off"
          spellCheck={false}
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
            aria-label="Clear search"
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
              ? 'No matches. Try a feature name such as “castling”, “twins” or “DPI”.'
              : results.length === 1
                ? '1 matching topic'
                : results.length + ' matching topics'}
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
