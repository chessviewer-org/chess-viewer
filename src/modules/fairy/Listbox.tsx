import { memo, useEffect, useRef } from 'react';

import { Check } from '@/assets/icons';
import { useDropdownPlacement } from '@/lib/hooks/useDropdownPlacement';
import { t } from '@/lib/language/translate';

import styles from './styles/keyword-editor.module.scss';

export interface ListboxOption {
  value: string;
  label: string;
  detail?: string | undefined;
  selected?: boolean;
}

interface ListboxProps {
  id: string;
  label: string;
  options: readonly ListboxOption[];
  active: number;
  highlight?: string;
  inline?: boolean;
  empty: string;
  onActive: (index: number) => void;
  onPick: (option: ListboxOption) => void;
}

interface HighlightedProps {
  text: string;
  term: string;
}

function Highlighted({ text, term }: HighlightedProps) {
  const start = text.toLowerCase().indexOf(term);
  if (!term || start < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, start)}
      <mark className={styles.match}>
        {text.slice(start, start + term.length)}
      </mark>
      {text.slice(start + term.length)}
    </>
  );
}

export const Listbox = memo(function Listbox({
  id,
  label,
  options,
  active,
  highlight = '',
  inline,
  empty,
  onActive,
  onPick
}: ListboxProps) {
  const listRef = useRef<HTMLDivElement>(null);
  useDropdownPlacement(listRef, true, options.length);
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  return (
    <div
      ref={listRef}
      id={id}
      role="listbox"
      tabIndex={-1}
      aria-label={label}
      className={styles.list}
      data-inline={inline || undefined}
      onMouseDown={(event) => event.preventDefault()}
    >
      {options.map((option, index) => (
        <button
          type="button"
          tabIndex={-1}
          key={option.value}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          data-index={index}
          data-added={option.selected || undefined}
          className={styles.option}
          onMouseEnter={() => onActive(index)}
          onClick={() => onPick(option)}
        >
          <span className={styles.optionName}>
            <Highlighted text={option.label} term={highlight} />
          </span>
          {option.detail && (
            <span className={styles.optionDetail}>{option.detail}</span>
          )}
          {option.selected && (
            <Check className={styles.optionCheck} aria-label={t('Added')} />
          )}
        </button>
      ))}
      {options.length === 0 && (
        <div className={styles.empty} role="presentation">
          {empty}
        </div>
      )}
    </div>
  );
});
