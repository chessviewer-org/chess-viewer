import { useId, useLayoutEffect, useRef, useState } from 'react';

import { Search, X } from '@/assets/icons';
import { useElementWidth } from '@/lib/hooks/useElementWidth';
import { t } from '@/lib/language/translate';

import catalogue from './styles/fairy-catalogue.module.scss';
import styles from './styles/search-field.module.scss';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

const MIN_SEARCH_WIDTH = 108;

export function SearchField({
  label,
  placeholder,
  value,
  onChange
}: SearchFieldProps) {
  const id = useId();
  const slotRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const width = useElementWidth(slotRef);
  const compact = width > 0 && width < MIN_SEARCH_WIDTH;
  const overlay = compact && expanded;
  useLayoutEffect(() => {
    const search = searchRef.current;
    if (!overlay || !search) return;
    inputRef.current?.focus({ preventScroll: true });
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      setExpanded(false);
      triggerRef.current?.focus({ preventScroll: true });
    };
    search.addEventListener('keydown', dismiss);
    return () => search.removeEventListener('keydown', dismiss);
  }, [overlay]);

  return (
    <>
      <div ref={slotRef} className={`${catalogue.search} ${styles.slot}`}>
        {compact && (
          <button
            ref={triggerRef}
            type="button"
            className={styles.trigger}
            aria-label={value ? t('{label}, filter applied', { label }) : label}
            aria-controls={id}
            aria-expanded={overlay}
            data-filtered={!!value || undefined}
            tabIndex={overlay ? -1 : undefined}
            onClick={() => setExpanded(true)}
          >
            <Search aria-hidden="true" />
          </button>
        )}
      </div>
      <search
        ref={searchRef}
        className={`${catalogue.search} ${styles.search}`}
        aria-label={label}
        data-overlay={overlay || undefined}
        hidden={compact && !expanded}
        onBlur={(event) => {
          if (overlay && !event.currentTarget.contains(event.relatedTarget)) {
            setExpanded(false);
          }
        }}
      >
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        <Search className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          type="search"
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck="false"
        />
        {value && (
          <button
            type="button"
            className={styles.clear}
            aria-label={t('Clear {name}', { name: label.toLowerCase() })}
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
          >
            <X className={styles.clearIcon} aria-hidden="true" />
          </button>
        )}
      </search>
    </>
  );
}
