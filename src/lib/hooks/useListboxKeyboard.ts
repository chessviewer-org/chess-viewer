import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

export interface UseListboxKeyboardParams {
  isOpen: boolean;
  optionCount: number;
  selectedIndex: number;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (index: number) => void;
  getOptionLabel?: (index: number) => string;
}

interface UseListboxKeyboard {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

const TYPEAHEAD_RESET_MS = 500;

function clampIndex(index: number, count: number): number {
  if (count <= 0) return -1;
  if (index < 0) return 0;
  if (index >= count) return count - 1;
  return index;
}

export function useListboxKeyboard({
  isOpen,
  optionCount,
  selectedIndex,
  onOpen,
  onClose,
  onSelect,
  getOptionLabel
}: UseListboxKeyboardParams): UseListboxKeyboard {
  const [cursor, setCursor] = useState(
    isOpen ? Math.max(selectedIndex, 0) : -1
  );
  const [openState, setOpenState] = useState(isOpen);
  if (openState !== isOpen) {
    setOpenState(isOpen);
    setCursor(isOpen ? Math.max(selectedIndex, 0) : -1);
  }
  const activeIndex = cursor < 0 ? cursor : clampIndex(cursor, optionCount);
  const typeaheadRef = useRef<{ query: string; timer: number | null }>({
    query: '',
    timer: null
  });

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

      const start = Math.max(activeIndex, 0);
      for (let offset = 0; offset < optionCount; offset += 1) {
        const index =
          (start + (state.query.length > 1 ? 0 : 1) + offset) % optionCount;
        const label = getOptionLabel(index).toLowerCase();
        if (label.startsWith(state.query)) {
          setCursor(index);
          return;
        }
      }
    },
    [activeIndex, getOptionLabel, optionCount]
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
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
          setCursor(
            clampIndex((activeIndex < 0 ? -1 : activeIndex) + 1, optionCount)
          );
          break;
        case 'ArrowUp':
          event.preventDefault();
          setCursor(
            clampIndex(
              (activeIndex < 0 ? optionCount : activeIndex) - 1,
              optionCount
            )
          );
          break;
        case 'Home':
          event.preventDefault();
          setCursor(clampIndex(0, optionCount));
          break;
        case 'End':
          event.preventDefault();
          setCursor(clampIndex(optionCount - 1, optionCount));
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

  return { activeIndex, setActiveIndex: setCursor, onKeyDown };
}
