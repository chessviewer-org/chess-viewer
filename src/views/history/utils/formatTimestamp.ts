import { tDate } from '@/lib/language/translate';

export function formatDate(timestamp: number): string {
  return tDate(timestamp, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

export function formatTime(timestamp: number): string {
  return tDate(timestamp, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}
