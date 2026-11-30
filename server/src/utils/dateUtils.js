import env from '../config/env.js';
import ApiError from './ApiError.js';

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Parses "+05:30" or "-04:00" into signed total minutes.
 */
export function parseOffsetMinutes(offsetStr = env.clinicTimezoneOffset) {
  const match = /^([+-])(\d{2}):(\d{2})$/.exec(offsetStr);
  if (!match) return 330; // fallback IST +05:30
  const sign = match[1] === '-' ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
}

/**
 * Parses YYYY-MM-DD into a strict UTC midnight Date without timezone drift.
 */
export function parseDateOnlyUTC(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new ApiError(400, 'Invalid date format. Expected YYYY-MM-DD');
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new ApiError(400, 'Invalid calendar date');
  }
  return date;
}

/**
 * Formats a Date (or string) into YYYY-MM-DD in UTC.
 */
export function formatDateOnlyUTC(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns current wall-clock date string and minutes-from-midnight in clinic timezone.
 */
export function getClinicNow(offsetStr = env.clinicTimezoneOffset, nowMs = Date.now()) {
  const offsetMinutes = parseOffsetMinutes(offsetStr);
  const shifted = new Date(nowMs + offsetMinutes * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  return {
    dateStr: `${year}-${month}-${day}`,
    minutesFromMidnight: hours * 60 + minutes,
    timestampMs: nowMs,
  };
}

/**
 * Converts a clinic local YYYY-MM-DD and HH:MM into real UTC epoch milliseconds.
 */
export function getSlotTimestampMs(dateStr, timeHHMM, offsetStr = env.clinicTimezoneOffset) {
  const date = parseDateOnlyUTC(dateStr);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const offsetMinutes = parseOffsetMinutes(offsetStr);
  const utcWallMs = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    hh,
    mm,
    0,
    0
  );
  return utcWallMs - offsetMinutes * 60 * 1000;
}

export function getWeekdayName(dateStr) {
  const date = parseDateOnlyUTC(dateStr);
  return WEEKDAYS[date.getUTCDay()];
}

export function timeToMinutes(hhmm) {
  if (typeof hhmm !== 'string' || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(hhmm)) {
    throw new ApiError(400, `Invalid time format "${hhmm}". Expected HH:MM (24-hour)`);
  }
  const [hh, mm] = hhmm.split(':').map(Number);
  return hh * 60 + mm;
}

export function minutesToTime(totalMinutes) {
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function addDaysToDateStr(dateStr, days) {
  const date = parseDateOnlyUTC(dateStr);
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateOnlyUTC(date);
}
