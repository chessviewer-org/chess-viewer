import type { KeywordGrammar } from 'problemist/popeye';
import type { PopeyeKeyword } from 'problemist/popeye';
import { memo, type Ref, useId } from 'react';

import { Code2 } from '@/assets/icons';
import { t } from '@/lib/language/translate';

import { useKeywordEditor } from './hooks/useKeywordEditor';
import { KeywordChip } from './KeywordChip';
import { KEYWORD_PHRASES, type KeywordNoun } from './keywordPhrases';
import { KeywordTextMode } from './KeywordTextMode';
import { Listbox } from './Listbox';
import styles from './styles/keyword-editor.module.scss';

interface KeywordEditorProps {
  id: string;
  noun: KeywordNoun;
  keywords: readonly PopeyeKeyword[];
  grammar: KeywordGrammar;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string | undefined;
  inputRef?: Ref<HTMLInputElement | HTMLTextAreaElement>;
}

export const KeywordEditor = memo(function KeywordEditor({
  id,
  noun,
  keywords,
  grammar,
  value,
  onChange,
  invalid,
  describedBy,
  inputRef
}: KeywordEditorProps) {
  const listId = useId();
  const phrases = KEYWORD_PHRASES[noun];
  const {
    query,
    setQuery,
    open,
    setOpen,
    active,
    setActive,
    editing,
    setEditing,
    textMode,
    setTextMode,
    notice,
    setNotice,
    comboRef,
    items,
    keys,
    byName,
    options,
    term,
    write,
    add,
    commit,
    onComboKey,
    setComboRef
  } = useKeywordEditor({ keywords, grammar, value, onChange, inputRef });

  if (textMode)
    return (
      <KeywordTextMode
        id={id}
        noun={noun}
        value={value}
        rows={Math.max(3, items.length + 1)}
        invalid={invalid}
        describedBy={describedBy}
        inputRef={inputRef}
        onChange={onChange}
        onDone={() => setTextMode(false)}
      />
    );

  const expanded = open && !editing;
  return (
    <>
      <div
        role="presentation"
        className={styles.box}
        data-open={expanded || undefined}
        data-invalid={invalid || !!notice || undefined}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            event.preventDefault();
            comboRef.current?.focus();
          }
        }}
      >
        <ul className={styles.chips} aria-label={t(phrases.added)}>
          {items.map((item, index) => (
            <KeywordChip
              key={keys[index]}
              item={item}
              syntax={
                item.keyword ? byName.get(item.keyword)?.syntax : undefined
              }
              editing={editing?.index === index ? editing.text : null}
              onEditChange={(text) => setEditing({ index, text })}
              onStartEdit={() => setEditing({ index, text: item.text })}
              onCommit={commit}
              onCommitAndFocusCombo={() => {
                commit();
                comboRef.current?.focus();
              }}
              onCancelEdit={() => setEditing(null)}
              onRemove={() =>
                write(items.filter((_, other) => other !== index))
              }
            />
          ))}
          <li className={styles.comboItem}>
            <input
              id={id}
              ref={setComboRef}
              role="combobox"
              aria-expanded={expanded}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                expanded && options[active] ? `${listId}-${active}` : undefined
              }
              aria-invalid={invalid || !!notice || undefined}
              aria-describedby={describedBy}
              className={styles.comboInput}
              placeholder={
                items.length > 0 ? t(phrases.add) : t(phrases.search)
              }
              value={query}
              autoComplete="off"
              spellCheck="false"
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setNotice('');
                setOpen(true);
              }}
              onKeyDown={onComboKey}
            />
          </li>
        </ul>
        <button
          type="button"
          className={styles.tool}
          aria-label={t(phrases.edit)}
          title={t('Edit as Popeye text')}
          onClick={() => setTextMode(true)}
        >
          <Code2 aria-hidden="true" />
        </button>
        {expanded && (
          <Listbox
            id={listId}
            label={t(phrases.list)}
            options={options}
            active={active}
            highlight={term}
            empty={t(phrases.none, { query: query.trim() })}
            onActive={setActive}
            onPick={(option) => add(option.value)}
          />
        )}
      </div>
      {notice && (
        <p className={styles.notice} role="alert">
          {notice}
        </p>
      )}
    </>
  );
});
