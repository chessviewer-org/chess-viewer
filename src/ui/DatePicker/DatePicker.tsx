import { memo, useCallback, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { Calendar, ChevronLeft, ChevronRight } from '@/assets/icons';
import { useOutsideClick } from '@/lib/hooks/useDOM';
import { t } from '@/lib/language/translate';

import { formatDate, formatMonth } from './calendar';
import { CalendarGrid } from './CalendarGrid';
import { useCalendarState } from './hooks/useCalendarState';
import { usePopoverCoords } from './hooks/usePopoverCoords';
import styles from './styles/date-picker.module.scss';

interface DatePickerProps {
  value: Date | string | number | null | undefined;
  onChange: (value: number | undefined) => void;
  placeholder?: string;
  label?: string;
  align?: 'left' | 'right';
}

const DatePicker = memo(function DatePicker({
  value,
  onChange,
  placeholder = t('Select date'),
  label,
  align = 'left'
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const dialogLabelId = `${baseId}-dialog-label`;

  const coords = usePopoverCoords(isOpen, align, triggerRef, dropdownRef);
  useOutsideClick([containerRef, dropdownRef], () => setIsOpen(false), isOpen);

  const closeAndRestoreFocus = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  const choose = (next: number | undefined) => {
    onChange(next);
    closeAndRestoreFocus();
  };

  const calendar = useCalendarState({
    value,
    isOpen,
    gridRef,
    onSelect: choose,
    onEscape: closeAndRestoreFocus
  });
  const { year, month } = calendar;

  return (
    <div className={styles.dpRoot} ref={containerRef}>
      {label && (
        <label id={`${baseId}-label`} className={styles.dpLabel}>
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        {...(label ? { 'aria-labelledby': `${baseId}-label` } : {})}
        className={styles.dpTrigger}
      >
        <span className={value ? styles.dpValue : styles.dpPlaceholder}>
          {value ? formatDate(value) : placeholder}
        </span>
        <Calendar aria-hidden="true" className={styles.dpTriggerIcon} />
      </button>

      {createPortal(
        <div
          ref={dropdownRef}
          role="dialog"
          aria-modal="false"
          aria-hidden={!isOpen}
          aria-labelledby={dialogLabelId}
          data-state={isOpen ? 'open' : 'closed'}
          className={styles.dpDropdown}
          style={{
            position: 'fixed',
            top: coords?.top ?? -9999,
            left: coords?.left ?? -9999,
            visibility: coords ? 'visible' : 'hidden',
            zIndex: 60
          }}
        >
          <div className={styles.dpHeader}>
            <div className={styles.dpHeaderRow}>
              <button
                type="button"
                onClick={calendar.previousMonth}
                aria-label={t('Previous month')}
                className={styles.dpHeaderBtn}
              >
                <ChevronLeft
                  aria-hidden="true"
                  className={styles.dpHeaderIcon}
                />
              </button>
              <div
                id={dialogLabelId}
                aria-live="polite"
                className={styles.dpMonthTitle}
              >
                {formatMonth(year, month)}
              </div>
              <button
                type="button"
                onClick={calendar.nextMonth}
                aria-label={t('Next month')}
                className={styles.dpHeaderBtn}
              >
                <ChevronRight
                  aria-hidden="true"
                  className={styles.dpHeaderIcon}
                />
              </button>
            </div>
          </div>

          <CalendarGrid
            gridRef={gridRef}
            labelId={dialogLabelId}
            year={year}
            month={month}
            firstDay={calendar.firstDay}
            daysInMonth={calendar.daysInMonth}
            focusedDay={calendar.focusedDay}
            selected={value ? new Date(value) : null}
            onSelect={calendar.selectDay}
            onKeyDown={calendar.onGridKeyDown}
          />

          <div className={styles.dpFooter}>
            <button
              type="button"
              onClick={() => choose(undefined)}
              className={styles.dpFooterClear}
            >
              {t('Clear')}
            </button>
            <button
              type="button"
              onClick={() => choose(Date.now())}
              className={styles.dpFooterToday}
            >
              {t('Today')}
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
});
DatePicker.displayName = 'DatePicker';
export { DatePicker };
