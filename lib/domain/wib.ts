import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { addDays, differenceInCalendarDays } from 'date-fns';

export const WIB_TIMEZONE = 'Asia/Jakarta';

/**
 * Format a UTC Date strictly in Asia/Jakarta (WIB).
 */
export function formatWibDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatInTimeZone(d, WIB_TIMEZONE, 'dd MMM yyyy');
}

export function formatWibDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${formatInTimeZone(d, WIB_TIMEZONE, 'dd MMM yyyy, HH:mm')} WIB`;
}

/**
 * Return the YYYY-MM-DD accounting date key strictly in Asia/Jakarta (WIB).
 * Orders placed between 00:00-06:59 WIB map to the WIB date, not the previous UTC day.
 */
export function getWibAccountingDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatInTimeZone(d, WIB_TIMEZONE, 'yyyy-MM-dd');
}

export function getWibAccountingMonthKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatInTimeZone(d, WIB_TIMEZONE, 'yyyy-MM');
}

/**
 * Convert a WIB calendar day range (YYYY-MM-DD) into exact UTC start/end Date bounds
 * for MySQL indexed range queries.
 */
export function getWibDayRangeUtc(dateKey: string): { startUtc: Date; endUtc: Date } {
  const startUtc = fromZonedTime(`${dateKey}T00:00:00.000`, WIB_TIMEZONE);
  const endUtc = fromZonedTime(`${dateKey}T23:59:59.999`, WIB_TIMEZONE);
  return { startUtc, endUtc };
}

export function computeDueDateWib(orderDateUtc: Date, paymentTermDays: number): Date {
  const wibKey = getWibAccountingDateKey(orderDateUtc);
  const baseDay = fromZonedTime(`${wibKey}T23:59:59.999`, WIB_TIMEZONE);
  return addDays(baseDay, Math.max(0, paymentTermDays));
}

export type AgingBucket = '0-14' | '15-30' | '31+';

/**
 * Classify receivable aging in Asia/Jakarta calendar days.
 */
export function getReceivableAgingBucket(
  dueDateUtc: Date,
  referenceUtc: Date = new Date(),
): { daysOverdue: number; bucket: AgingBucket } {
  const dueKey = getWibAccountingDateKey(dueDateUtc);
  const refKey = getWibAccountingDateKey(referenceUtc);
  const dueLocal = new Date(`${dueKey}T00:00:00Z`);
  const refLocal = new Date(`${refKey}T00:00:00Z`);
  const daysOverdue = Math.max(0, differenceInCalendarDays(refLocal, dueLocal));

  if (daysOverdue <= 14) {
    return { daysOverdue, bucket: '0-14' };
  }
  if (daysOverdue <= 30) {
    return { daysOverdue, bucket: '15-30' };
  }
  return { daysOverdue, bucket: '31+' };
}
