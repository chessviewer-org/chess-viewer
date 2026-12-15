import type { KeyboardEventHandler, RefObject } from 'react';
import { useState } from 'react';

import { formatLongDate, WEEK_DAYS } from './calendar';
import styles from './styles/date-picker.module.scss';

interface Props {
  gridRef: RefObject<HTMLDivElement | null>;
  labelId: string;
  year: number;
  month: number;
  firstDay: number;
  daysInMonth: number;
  focusedDay: number;
  selected: Date | null;
  onSelect: (day: number) => void;
  onKeyDown: KeyboardEventHandler<HTMLDivElement>;
}

export function CalendarGrid({
  gridRef,
  labelId,
  year,
  month,
  firstDay,
  daysInMonth,
  focusedDay,
  selected,
  onSelect,
  onKeyDown
}: Props) {
  const [today] = useState(() => new Date());
  const matches = (date: Date | null, day: number) =>
    date?.getDate() === day &&
    date.getMonth() === month &&
    date.getFullYear() === year;

  const dayClass = (day: number) =>
    matches(selected, day)
      ? styles['dpDaySelected']
      : matches(today, day)
        ? styles['dpDayToday']
        : styles['dpDayNormal'];

  return (
    <div className={styles['dpBody']}>
      <div className={styles['dpGrid']} aria-hidden="true">
        {WEEK_DAYS.map((day) => (
          <div key={day} className={styles['dpWeekDay']}>
            {day}
          </div>
        ))}
      </div>

      <div
        ref={gridRef}
        role="grid"
        tabIndex={-1}
        aria-labelledby={labelId}
        onKeyDown={onKeyDown}
        className={styles['dpGrid']}
      >
        {Array.from(
          { length: Math.ceil((firstDay + daysInMonth) / 7) },
          (_, week) => (
            <div
              key={`${year}-${month}-${week}`}
              role="row"
              className={styles['dpWeek']}
            >
              {WEEK_DAYS.map((weekDay, weekIndex) => {
                const day = week * 7 + weekIndex - firstDay + 1;
                if (day > daysInMonth) return null;
                if (day < 1)
                  return (
                    <div
                      key={weekDay}
                      role="presentation"
                      className={styles['dpEmptyCell']}
                    />
                  );
                return (
                  <button
                    key={weekDay}
                    data-day={day}
                    type="button"
                    role="gridcell"
                    aria-selected={matches(selected, day)}
                    aria-label={formatLongDate(year, month, day)}
                    tabIndex={day === focusedDay ? 0 : -1}
                    onClick={() => onSelect(day)}
                    className={`${styles['dpDayCell']} ${dayClass(day)}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}
