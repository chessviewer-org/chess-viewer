import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseListboxKeyboardParams {
  isOpen: boolean;
  optionCount: number;
  selectedIndex: number;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (index: number) => void;
  getOptionLabel?: (index: number) => string;
}

export interface UseListboxKeyboard {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}

const TYPEAHEAD_RESET_MS = 500;

const clampIndex = (index: number, count: number): number => {
  if (count <= 0) return -1;
  if (index < 0) return 0;
  if (index >= count) return count - 1;
  return index;
};

export function useListboxKeyboard({
  isOpen,
  optionCount,
  selectedIndex,
  onOpen,
  onClose,
  onSelect,
  getOptionLabel
}: UseListboxKeyboardParams): UseListboxKeyboard {
  const [activeIndex, setActiveIndex] = useState(-1);
  const typeaheadRef = useRef<{ query: string; timer: number | null }>({
    query: '',
    timer: null
  });

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    } else {
      setActiveIndex(-1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex((current) =>
      current < 0 ? current : clampIndex(current, optionCount)
    );
  }, [optionCount]);

  useEffect(() => {
    const typeahead = typeaheadRef.current;
    return () => {
      if (typeahead.timer !== null) {
        window.clearTimeout(typeahead.timer);
      }
    };
  }, []);

  const runTypeahead = useCallback(
    (char: string) => {
      if (!getOptionLabel || optionCount === 0) return;
      const state = typeaheadRef.current;
      if (state.timer !== null) {
        window.clearTimeout(state.timer);
      }
      state.query += char.toLowerCase();
      state.timer = window.setTimeout(() => {
        state.query = '';
        state.timer = null;
      }, TYPEAHEAD_RESET_MS);

      const start = activeIndex < 0 ? 0 : activeIndex;
      for (let offset = 0; offset < optionCount; offset += 1) {
        const index =
          (start + (state.query.length > 1 ? 0 : 1) + offset) % optionCount;
        const label = getOptionLabel(index).toLowerCase();
        if (label.startsWith(state.query)) {
          setActiveIndex(index);
          return;
        }
      }
    },
    [activeIndex, getOptionLabel, optionCount]
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const { key } = event;

      if (!isOpen) {
        if (
          key === 'ArrowDown' ||
          key === 'ArrowUp' ||
          key === 'Enter' ||
          key === ' ' ||
          key === 'Spacebar'
        ) {
          event.preventDefault();
          onOpen();
        }
        return;
      }

      switch (key) {
        case 'ArrowDown':
          event.preventDefault();
          setActiveIndex((current) =>
            clampIndex((current < 0 ? -1 : current) + 1, optionCount)
          );
          break;
        case 'ArrowUp':
          event.preventDefault();
          setActiveIndex((current) =>
            clampIndex((current < 0 ? optionCount : current) - 1, optionCount)
          );
          break;
        case 'Home':
          event.preventDefault();
          setActiveIndex(clampIndex(0, optionCount));
          break;
        case 'End':
          event.preventDefault();
          setActiveIndex(clampIndex(optionCount - 1, optionCount));
          break;
        case 'Enter':
        case ' ':
        case 'Spacebar':
          if (key !== 'Enter' && getOptionLabel === undefined) {
            return;
          }
          event.preventDefault();
          if (activeIndex >= 0 && activeIndex < optionCount) {
            onSelect(activeIndex);
          }
          break;
        case 'Escape':
          event.preventDefault();
          onClose();
          break;
        case 'Tab':
          onClose();
          break;
        default:
          if (key.length === 1 && !event.ctrlKey && !event.metaKey) {
            runTypeahead(key);
          }
      }
    },
    [
      activeIndex,
      getOptionLabel,
      isOpen,
      onClose,
      onOpen,
      onSelect,
      optionCount,
      runTypeahead
    ]
  );

  return { activeIndex, setActiveIndex, onKeyDown };
}
