export const MAX_DAILY_MEMORY_LENGTH = 600;
const dateFormat = /^\d{4}-\d{2}-\d{2}$/;

export function civilDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((value, index) => String(value).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

export function isCivilDay(day: string) {
  if (!dateFormat.test(day)) return false;
  const date = new Date(day + 'T12:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function monthKey(day: string) { return day.slice(0, 7); }

export function shiftMonth(month: string, number: number) {
  const date = new Date(month + '-01T12:00:00.000Z');
  date.setUTCMonth(date.getUTCMonth() + number);
  return date.toISOString().slice(0, 7);
}

export function monthDays(month: string, mondayFirst: boolean) {
  const first = new Date(month + '-01T12:00:00.000Z');
  const offset = (first.getUTCDay() + (mondayFirst ? 6 : 0)) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    const cell = new Date(first);
    cell.setUTCDate(index - offset + 1);
    return cell.toISOString().slice(0, 10);
  });
}

export function civilLabel(day: string, locale: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(day + 'T12:00:00.000Z'));
}
