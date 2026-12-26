import type { PopeyeKeyword } from 'problemist/popeye';
import {
  itemsText,
  type KeywordGrammar,
  keywordItems
} from 'problemist/popeye';
import { type KeyboardEvent, type Ref, useMemo, useRef, useState } from 'react';

import { useValueChange } from '@/lib/hooks/useValueChange';
import { t } from '@/lib/language/translate';
import {
  needsParameters,
  rankKeywords,
  uniqueKeys
} from '@/modules/fairy/keywordSearch';
import type { ListboxOption } from '@/modules/fairy/Listbox';

interface Params {
  keywords: readonly PopeyeKeyword[];
  grammar: KeywordGrammar;
  value: string;
  onChange: (value: string) => void;
  inputRef: Ref<HTMLInputElement | HTMLTextAreaElement> | undefined;
}

function assignRef(
  target: Ref<HTMLInputElement | HTMLTextAreaElement> | undefined,
  element: HTMLInputElement | null
) {
  if (typeof target === 'function') target(element);
  else if (target) target.current = element;
}

export function useKeywordEditor({
  keywords,
  grammar,
  value,
  onChange,
  inputRef
}: Params) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState<{
    index: number;
    text: string;
  } | null>(null);
  const [textMode, setTextMode] = useState(false);
  const [notice, setNotice] = useState('');
  const comboRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo(() => keywordItems(value, grammar), [value, grammar]);
  const keys = useMemo(() => uniqueKeys(items), [items]);
  const byName = useMemo(
    () => new Map(keywords.map((keyword) => [keyword.name, keyword])),
    [keywords]
  );
  const added = useMemo(
    () => new Set(items.map(({ keyword }) => keyword).filter(Boolean)),
    [items]
  );
  const sorted = useMemo(
    () => [...keywords].sort((a, b) => a.name.localeCompare(b.name)),
    [keywords]
  );
  const term = query.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  const matches = useMemo(() => rankKeywords(sorted, term), [term, sorted]);
  const options: ListboxOption[] = useMemo(
    () =>
      matches.map((keyword) => ({
        value: keyword.name,
        label: keyword.name,
        detail: keyword.syntax,
        selected: added.has(keyword.name)
      })),
    [matches, added]
  );

  useValueChange(term, () => setActive(0));

  const write = (next: typeof items) => onChange(itemsText(next));

  const add = (text: string) => {
    const typed = text.trim();
    const name = grammar.resolve(typed.split(/\s+/)[0] ?? '');
    if (!name) {
      setNotice(
        t(
          'Popeye does not recognise “{text}”, or the abbreviation is ambiguous.',
          { text: typed }
        )
      );
      return;
    }
    const entry = /\s/.test(typed) ? typed : name;
    const next = [...items, { keyword: name, text: entry }];
    write(next);
    setQuery('');
    setNotice('');
    setOpen(false);
    if (entry === name && needsParameters(byName.get(name)))
      setEditing({ index: next.length - 1, text: `${name} ` });
  };

  const commit = () => {
    if (!editing) return;
    const text = editing.text.trim().replaceAll(/\s+/g, ' ');
    write(
      text
        ? items.map((item, index) =>
            index === editing.index ? { ...item, text } : item
          )
        : items.filter((_, index) => index !== editing.index)
    );
    setEditing(null);
  };

  const onComboKey = (event: KeyboardEvent<HTMLInputElement>) => {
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
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const typed = query.trim();
      const option = open ? options[active] : undefined;
      if (typed.includes(' ') || (!option && typed)) add(typed);
      else if (option) add(option.value);
    } else if (event.key === 'Escape') setOpen(false);
    else if (event.key === 'Backspace' && !query && items.length > 0)
      write(items.slice(0, -1));
  };

  const setComboRef = (element: HTMLInputElement | null) => {
    comboRef.current = element;
    assignRef(inputRef, element);
  };

  return {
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
  };
}
