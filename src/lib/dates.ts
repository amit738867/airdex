const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isIsoDate(value: string | null | undefined): value is string {
  if (!value || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const parsed = parseIsoDate(value);
  return toIsoDate(parsed) === value;
}

export function addDaysIso(value: string, days: number): string {
  const date = parseIsoDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
}

export function monthStartIso(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

export function addMonthsIso(value: string, months: number): string {
  const date = parseIsoDate(monthStartIso(value));
  date.setUTCMonth(date.getUTCMonth() + months);
  return toIsoDate(date);
}

export function monthKey(value: string): string {
  return value.slice(0, 7);
}

export function daysInMonth(month: string): number {
  const start = parseIsoDate(`${monthKey(month)}-01`);
  const nextMonth = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
  );
  return Math.round((nextMonth.getTime() - start.getTime()) / 86_400_000);
}

export function calendarDays(month: string): string[] {
  const count = daysInMonth(month);
  return Array.from(
    { length: count },
    (_, index) => `${monthKey(month)}-${String(index + 1).padStart(2, "0")}`,
  );
}

export function leadingWeekdayOffset(month: string): number {
  return parseIsoDate(`${monthKey(month)}-01`).getUTCDay();
}

export function compareIsoDates(a: string, b: string): number {
  return a.localeCompare(b);
}

export function isBeforeIsoDate(a: string, b: string): boolean {
  return compareIsoDates(a, b) < 0;
}

export function daysBetweenIso(start: string, end: string): number {
  return Math.round(
    (parseIsoDate(end).getTime() - parseIsoDate(start).getTime()) / 86_400_000,
  );
}

export function recentMonthKeys(endMonth: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) =>
    monthKey(addMonthsIso(endMonth, index - count + 1)),
  );
}

function formatWith(
  value: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(parseIsoDate(value));
}

export function formatDateShort(value: string): string {
  return formatWith(value, { month: "short", day: "numeric" });
}

export function formatDateMedium(value: string): string {
  return formatWith(value, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateLong(value: string): string {
  return formatWith(value, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatWeekdayShort(value: string): string {
  return formatWith(value, { weekday: "short" });
}

export function formatMonthLong(value: string): string {
  return formatWith(`${monthKey(value)}-01`, {
    month: "long",
    year: "numeric",
  });
}

export function formatMonthShort(value: string): string {
  return formatWith(`${monthKey(value)}-01`, {
    month: "short",
    year: "numeric",
  });
}

export function formatMonthDay(value: string): string {
  return formatWith(`${monthKey(value)}-01`, {
    month: "short",
    day: "numeric",
  });
}
