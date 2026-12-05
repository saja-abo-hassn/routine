export function getTodayDateKey(timezone = 'UTC', now = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

export function getMonthKeyFromDateKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function getDayOfWeekFromDateKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
}

export function getWeekBoundsForDateKey(dateKey: string): { startDateKey: string; endDateKey: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const current = new Date(Date.UTC(y!, m! - 1, d!));
  const dayOfWeek = current.getUTCDay(); // 0=Sun..6=Sat
  const start = new Date(current);
  start.setUTCDate(current.getUTCDate() - dayOfWeek);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  return {
    startDateKey: start.toISOString().slice(0, 10),
    endDateKey: end.toISOString().slice(0, 10),
  };
}

export function parseDateTimeInTimezone(
  dateKey: string,
  time24: string,
  timezone = 'UTC',
): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hour, minute] = time24.split(':').map(Number);
  const utcGuess = Date.UTC(year!, month! - 1, day!, hour!, minute!, 0, 0);

  // Determine timezone offset at utcGuess using Intl parts.
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcGuess));

  const map = new Map(parts.map((part) => [part.type, Number(part.value)]));
  const zonedAsUtc = Date.UTC(
    map.get('year')!,
    map.get('month')! - 1,
    map.get('day')!,
    (map.get('hour') ?? 0) % 24,
    map.get('minute')!,
    map.get('second')!,
    0,
  );

  const offsetMs = zonedAsUtc - utcGuess;
  return new Date(utcGuess - offsetMs);
}
