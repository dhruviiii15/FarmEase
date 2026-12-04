export const BUSINESS_TIMEZONE = 'Asia/Kolkata';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Returns today's calendar date (YYYY-MM-DD) in the Asia/Kolkata business timezone.
 */
export function todayIstIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date (no rollover like 2026-02-31).
 */
export function isValidIsoDate(iso: string): boolean {
  const match = ISO_DATE_RE.exec(iso);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/**
 * Parses a validated YYYY-MM-DD string into a normalized UTC midnight Date.
 */
export function parseIsoDateUtcMidnight(iso: string): Date {
  if (!isValidIsoDate(iso)) {
    throw new Error(`Invalid calendar date: ${iso}`);
  }
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Formats a UTC midnight Date as YYYY-MM-DD.
 */
export function formatUtcDateAsIso(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds whole days to a YYYY-MM-DD calendar date without DST/local-timezone drift.
 */
export function addDaysIso(iso: string, days: number): string {
  if (!isValidIsoDate(iso)) {
    throw new Error(`Invalid calendar date: ${iso}`);
  }
  if (!Number.isInteger(days) || days < 0) {
    throw new Error(`Invalid day offset: ${days}`);
  }
  const [year, month, day] = iso.split('-').map(Number);
  const endUtc = new Date(Date.UTC(year, month - 1, day + days));
  return formatUtcDateAsIso(endUtc);
}

/**
 * Checks whether two half-open rental intervals [startA, endA) and [startB, endB) overlap.
 */
export function datesOverlap(
  startA: Date,
  endA: Date,
  startB: Date,
  endB: Date
): boolean {
  return startA.getTime() < endB.getTime() && endA.getTime() > startB.getTime();
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function calculateHalfOpenRentalSpan(
  startIso: string,
  endIso: string,
  options: { rejectPastStart?: boolean; maxDays?: number } = {}
): { startDateUtc: Date; endDateExclusiveUtc: Date; days: number } {
  if (!isValidIsoDate(startIso)) {
    throw new Error('Start date must be a valid YYYY-MM-DD calendar date.');
  }
  if (!isValidIsoDate(endIso)) {
    throw new Error('End date must be a valid YYYY-MM-DD calendar date.');
  }
  if (options.rejectPastStart && startIso < todayIstIso()) {
    throw new Error('Rental start date cannot be in the past (Asia/Kolkata).');
  }

  const startDateUtc = parseIsoDateUtcMidnight(startIso);
  const endDateExclusiveUtc = parseIsoDateUtcMidnight(endIso);
  const diffMs = endDateExclusiveUtc.getTime() - startDateUtc.getTime();

  if (diffMs <= 0) {
    throw new Error('End date must be after start date.');
  }

  const days = Math.round(diffMs / MS_PER_DAY);
  const maxDays = options.maxDays ?? 365;
  if (days < 1 || days > maxDays) {
    throw new Error(`Rental duration must be between 1 and ${maxDays} days.`);
  }

  return { startDateUtc, endDateExclusiveUtc, days };
}

