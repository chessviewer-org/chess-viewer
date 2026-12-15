import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState
} from 'react';

import {
  getDaysInMonth,
  getFirstDayOfMonth
} from '@/shared/ui/DatePicker/calendar';

type DateValue = Date | string | number | null | undefined;

interface Params {
  value: DateValue;
  isOpen: boolean;
  gridRef: RefObject<HTMLElement | null>;
  onSelect: (timestamp: number) => void;
  onEscape: () => void;
}

export function useCalendarState({
  value,
  isOpen,
  gridRef,
  onSelect,
  onEscape
}: Params) {
  const [viewDate, setViewDate] = useState(() =>
    value ? new Date(value) : new Date()
  );
  const [focusedDay, setFocusedDay] = useState(() =>
    (value ? new Date(value) : new Date()).getDate()
  );

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const focusDay = useCallback(
    (day: number) => {
      const node = gridRef.current?.querySelector<HTMLButtonElement>(
        `[data-day="${day}"]`
      );
      if (node && document.activeElement !== node) node.focus();
    },
    [gridRef]
  );

  useLayoutEffect(() => {
    if (!isOpen) return;
    const selected = value ? new Date(value) : null;
    const inView =
      selected?.getFullYear() === year && selected.getMonth() === month;
    const seedDay = inView
      ? selected.getDate()
      : Math.min(focusedDay, daysInMonth);
    setFocusedDay(seedDay);
    focusDay(seedDay);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally runs only when the popup opens
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) focusDay(focusedDay);
  }, [focusedDay, isOpen, month, year, focusDay]);

  const previousMonth = useCallback(
    () => setViewDate((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1)),
    []
  );
  const nextMonth = useCallback(
    () => setViewDate((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1)),
    []
  );

  const moveFocus = useCallback(
    (delta: number) => {
      const target = new Date(year, month, focusedDay + delta);
      if (target.getFullYear() !== year || target.getMonth() !== month)
        setViewDate(new Date(target.getFullYear(), target.getMonth(), 1));
      setFocusedDay(target.getDate());
    },
    [focusedDay, month, year]
  );

  const selectDay = useCallback(
    (day: number) => onSelect(new Date(year, month, day).getTime()),
    [onSelect, year, month]
  );

  const onGridKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const weekday = (d: number) => (d - 1 + firstDay) % 7;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => moveFocus(-1),
        ArrowRight: () => moveFocus(1),
        ArrowUp: () => moveFocus(-7),
        ArrowDown: () => moveFocus(7),
        Home: () => setFocusedDay((d) => Math.max(1, d - weekday(d))),
        End: () =>
          setFocusedDay((d) => Math.min(daysInMonth, d + (6 - weekday(d)))),
        PageUp: () => {
          previousMonth();
          setFocusedDay((d) => Math.min(d, getDaysInMonth(year, month - 1)));
        },
        PageDown: () => {
          nextMonth();
          setFocusedDay((d) => Math.min(d, getDaysInMonth(year, month + 1)));
        },
        Enter: () => selectDay(focusedDay),
        ' ': () => selectDay(focusedDay),
        Escape: onEscape
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    },
    [
      daysInMonth,
      firstDay,
      focusedDay,
      month,
      year,
      moveFocus,
      previousMonth,
      nextMonth,
      selectDay,
      onEscape
    ]
  );

  return {
    year,
    month,
    daysInMonth,
    firstDay,
    focusedDay,
    previousMonth,
    nextMonth,
    selectDay,
    onGridKeyDown
  };
}
