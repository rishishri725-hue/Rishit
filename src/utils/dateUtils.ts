export function getTodayKey(): string {
  const now = new Date();
  return formatDateKey(now);
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function shiftDate(dateKey: string, daysOffset: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + daysOffset);
  return formatDateKey(date);
}

export function getRelativeDateLabel(dateKey: string): string | null {
  const today = getTodayKey();
  if (dateKey === today) return 'Today';
  if (dateKey === shiftDate(today, -1)) return 'Yesterday';
  if (dateKey === shiftDate(today, 1)) return 'Tomorrow';
  return null;
}

export function formatFullDate(dateKey: string): {
  relative: string | null;
  dayOfWeek: string;
  formattedDate: string;
  shortMonthDay: string;
} {
  const date = parseDateKey(dateKey);
  const relative = getRelativeDateLabel(dateKey);

  const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });
  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const shortMonthDay = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return {
    relative,
    dayOfWeek,
    formattedDate,
    shortMonthDay,
  };
}

export function getWeekDays(centerDateKey: string, totalDays = 7): Array<{
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
  isSelected: boolean;
}> {
  const today = getTodayKey();
  const centerDate = parseDateKey(centerDateKey);
  // Place center date in middle of the range (3 days before, 3 days after)
  const offset = Math.floor(totalDays / 2);
  const result = [];

  for (let i = -offset; i <= offset; i++) {
    const d = new Date(centerDate);
    d.setDate(d.getDate() + i);
    const key = formatDateKey(d);
    result.push({
      dateKey: key,
      dayShort: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
      dayNumber: d.getDate(),
      isToday: key === today,
      isSelected: key === centerDateKey,
    });
  }

  return result;
}
