import { POPEYE_GOALS } from 'problemist/popeye';
import { memo, type Ref, useId, useState } from 'react';

import { t, tKnown } from '@/lib/language/translate';

import { Listbox, type ListboxOption } from './Listbox';
import styles from './styles/keyword-editor.module.scss';

const PRESETS: readonly ListboxOption[] = [
  { value: '#2', label: '#2', detail: 'Mate in 2' },
  { value: '#3', label: '#3', detail: 'Mate in 3' },
  { value: 'h#2', label: 'h#2', detail: 'Helpmate in 2' },
  { value: 'h#3', label: 'h#3', detail: 'Helpmate in 3' },
  { value: 's#2', label: 's#2', detail: 'Selfmate in 2' },
  { value: 'hs#2', label: 'hs#2', detail: 'Help-selfmate in 2' },
  { value: 'r#2', label: 'r#2', detail: 'Reflexmate in 2' },
  { value: 'ser-h#5', label: 'ser-h#5', detail: 'Series helpmate in 5' },
  { value: '=2', label: '=2', detail: 'Stalemate in 2' },
  { value: 'h=2', label: 'h=2', detail: 'Help-stalemate in 2' },
  ...POPEYE_GOALS.filter(
    ({ example }) => example !== '#2' && example !== '=2'
  ).map(({ example, detail }) => ({ value: example, label: example, detail }))
];

interface StipulationFieldProps {
  id: string;
  value: string;
  structured: boolean;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string | undefined;
  inputRef?: Ref<HTMLInputElement>;
}

export const StipulationField = memo(function StipulationField({
  id,
  value,
  structured,
  onChange,
  invalid,
  describedBy,
  inputRef
}: StipulationFieldProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const term = value.trim().toLowerCase();
  const options = PRESETS.map((preset) => ({
    ...preset,
    detail: preset.detail && tKnown(preset.detail),
    selected: preset.value === value.trim()
  }));
  const expanded = open && !structured;
  const pick = (option: ListboxOption) => {
    onChange(option.value);
    setOpen(false);
  };
  return (
    <div
      className={styles.box}
      data-open={expanded || undefined}
      data-invalid={invalid || undefined}
    >
      <input
        id={id}
        ref={inputRef}
        role={structured ? undefined : 'combobox'}
        aria-expanded={structured ? undefined : expanded}
        aria-controls={structured ? undefined : listId}
        aria-autocomplete={structured ? undefined : 'list'}
        aria-activedescendant={
          expanded && options[active] ? `${listId}-${active}` : undefined
        }
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={`${styles.comboInput} ${styles.single}`}
        value={value}
        maxLength={200}
        placeholder={
          structured ? t('Popeye SStipulation expression') : t('For example #2')
        }
        autoComplete="off"
        spellCheck="false"
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) =>
          onChange(event.currentTarget.value.replaceAll(/[\r\n]/g, ' '))
        }
        onKeyDown={(event) => {
          if (structured) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            setActive((current) =>
              Math.max(
                0,
                Math.min(
                  options.length - 1,
                  current + (event.key === 'ArrowDown' ? 1 : -1)
                )
              )
            );
          } else if (event.key === 'Enter' && expanded) {
            event.preventDefault();
            const option = options[active];
            if (option) pick(option);
          } else if (event.key === 'Escape') setOpen(false);
        }}
      />
      {expanded && (
        <Listbox
          id={listId}
          label={t('Common stipulations')}
          inline
          options={options}
          active={active}
          highlight={
            PRESETS.some(({ value: preset }) => preset === term) ? '' : term
          }
          empty=""
          onActive={setActive}
          onPick={pick}
        />
      )}
    </div>
  );
});
