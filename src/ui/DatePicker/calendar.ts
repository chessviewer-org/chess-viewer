import { tDate } from '@/lib/language/translate';
export const formatMonth = (year: number, month: number) =>
  tDate(new Date(year, month), { month: 'long', year: 'numeric' });

const FIRST_SUNDAY = 4;
export const weekDays = () =>
  Array.from({ length: 7 }, (_, day) =>
    tDate(new Date(2026, 0, FIRST_SUNDAY + day), { weekday: 'short' })
  );

export const getDaysInMonth = (year: number, month: number) =>
  new Date(year, month + 1, 0).getDate();

export const getFirstDayOfMonth = (year: number, month: number) =>
  new Date(year, month, 1).getDay();

export const formatDate = (timestamp: Date | string | number) =>
  tDate(new Date(timestamp), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

export const formatLongDate = (year: number, month: number, day: number) =>
  tDate(new Date(year, month, day), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
