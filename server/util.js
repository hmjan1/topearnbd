export const DAY_MS = 24 * 60 * 60 * 1000;
export const TZ = 'Asia/Dhaka';

export function r2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function nowISO() {
  return new Date().toISOString();
}

export function dhakaDay(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function dhakaTime(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

export function dayNumber(dayStr) {
  const [y, m, d] = String(dayStr).split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / DAY_MS);
}

export function dayDiff(fromDay, toDay) {
  return dayNumber(toDay) - dayNumber(fromDay);
}

export function weekdayShort(dayStr) {
  const [y, m, d] = String(dayStr).split('-').map(Number);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function addDaysISO(fromISO, days) {
  return new Date(new Date(fromISO).getTime() + days * DAY_MS).toISOString();
}

export function mobileOk(value) {
  return /^01[3-9]\d{8}$/.test(String(value || '').trim());
}

export function trxOk(value) {
  return /^[A-Za-z0-9_-]{6,60}$/.test(String(value || '').trim());
}

export function usernameOk(value) {
  return /^[A-Za-z0-9_.]{3,20}$/.test(String(value || '').trim());
}

export function clean(value, max = 200) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f]/g, ' ')
    .trim()
    .slice(0, max);
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function fail(status, message) {
  throw new ApiError(status, message);
}
