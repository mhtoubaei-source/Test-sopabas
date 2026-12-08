import {
  format,
  parseISO,
  addDays,
  subDays,
  getYear,
  getMonth,
  getDate,
  getDay,
  setYear,
  setMonth,
  setDate,
  addMonths,
  subMonths,
  isValid,
} from 'date-fns-jalali';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

// Saturday = 0 ... Friday = 6
export const PERSIAN_WEEKDAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
];

export const PERSIAN_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export function toPersianDigits(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

/**
 * Convert JS getDay() (0=Sun..6=Sat) into Persian weekday index (0=Sat..6=Fri)
 */
export function getPersianWeekdayIndex(date: Date): number {
  const jsDay = getDay(date); // 0=Sun..6=Sat
  return (jsDay + 1) % 7;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = parseISO(isoDate);
  if (!isValid(d)) return isoDate;
  const shifted = days >= 0 ? addDays(d, days) : subDays(d, Math.abs(days));
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, '0');
  const day = String(shifted.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatJalaliNumeric(isoOrDate: string | Date | undefined): string {
  if (!isoOrDate) return '—';
  const d = typeof isoOrDate === 'string' ? parseISO(isoOrDate) : isoOrDate;
  if (!isValid(d)) return '—';
  const y = getYear(d);
  const m = String(getMonth(d) + 1).padStart(2, '0');
  const day = String(getDate(d)).padStart(2, '0');
  return toPersianDigits(`${y}/${m}/${day}`);
}

export function formatJalaliLong(isoOrDate: string | Date | undefined): string {
  if (!isoOrDate) return '—';
  const d = typeof isoOrDate === 'string' ? parseISO(isoOrDate) : isoOrDate;
  if (!isValid(d)) return '—';
  const weekday = PERSIAN_WEEKDAYS[getPersianWeekdayIndex(d)];
  const day = toPersianDigits(getDate(d));
  const month = PERSIAN_MONTHS[getMonth(d)];
  const year = toPersianDigits(getYear(d));
  return `${weekday}، ${day} ${month} ${year}`;
}

export function formatJalaliShortDay(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? parseISO(isoOrDate) : isoOrDate;
  if (!isValid(d)) return '—';
  return `${toPersianDigits(getDate(d))} ${PERSIAN_MONTHS[getMonth(d)]}`;
}

export function formatJalaliMonthYear(date: Date): string {
  return `${PERSIAN_MONTHS[getMonth(date)]} ${toPersianDigits(getYear(date))}`;
}

export function formatTime24Fa(timeOrIso: string): string {
  if (!timeOrIso) return '';
  if (/^\d{2}:\d{2}/.test(timeOrIso)) {
    return toPersianDigits(timeOrIso.slice(0, 5));
  }
  const d = parseISO(timeOrIso);
  if (!isValid(d)) return toPersianDigits(timeOrIso);
  return toPersianDigits(format(d, 'HH:mm'));
}

export function getGreetingFa(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'صبح بخیر';
  if (hour < 17) return 'ظهر بخیر';
  if (hour < 20) return 'عصر بخیر';
  return 'شب بخیر';
}

export function formatDurationFa(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${toPersianDigits(m)} دقیقه`;
  if (m === 0) return `${toPersianDigits(h)} ساعت`;
  return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
}

export function getJalaliYearMonth(isoOrDate: string | Date): { year: number; month: number; day: number } {
  const d = typeof isoOrDate === 'string' ? parseISO(isoOrDate) : isoOrDate;
  return {
    year: getYear(d),
    month: getMonth(d), // 0-11
    day: getDate(d),
  };
}

export function dateToISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function jalaliToDate(jYear: number, jMonth0: number, jDay: number): Date {
  let d = new Date(2025, 2, 21, 12, 0, 0); // Norooz anchor
  d = setYear(d, jYear);
  d = setDate(d, 1);
  d = setMonth(d, jMonth0);
  d = setDate(d, jDay);
  return d;
}

export function getJalaliDaysInMonth(jYear: number, jMonth0: number): number {
  if (jMonth0 <= 5) return 31;
  if (jMonth0 <= 10) return 30;
  // Esfand: check leap year by testing day 30
  const d29 = jalaliToDate(jYear, 11, 29);
  const next = addDays(d29, 1);
  return getMonth(next) === 11 ? 30 : 29;
}

export interface JalaliCalendarCell {
  iso: string;
  jYear: number;
  jMonth: number;
  jDay: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  weekdayIndex: number;
}

export function getJalaliMonthGrid(jYear: number, jMonth0: number): JalaliCalendarCell[] {
  const todayIso = getTodayISO();
  const firstDayDate = jalaliToDate(jYear, jMonth0, 1);
  const startOffset = getPersianWeekdayIndex(firstDayDate); // 0=Sat
  const gridStart = subDays(firstDayDate, startOffset);
  const totalDays = getJalaliDaysInMonth(jYear, jMonth0);
  const totalCells = startOffset + totalDays > 35 ? 42 : 35;

  const cells: JalaliCalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const cellDate = addDays(gridStart, i);
    const iso = dateToISO(cellDate);
    const cy = getYear(cellDate);
    const cm = getMonth(cellDate);
    const cd = getDate(cellDate);
    cells.push({
      iso,
      jYear: cy,
      jMonth: cm,
      jDay: cd,
      inCurrentMonth: cy === jYear && cm === jMonth0,
      isToday: iso === todayIso,
      weekdayIndex: getPersianWeekdayIndex(cellDate),
    });
  }
  return cells;
}

export function getJalaliWeekDays(anchorIso: string): JalaliCalendarCell[] {
  const todayIso = getTodayISO();
  const anchor = parseISO(anchorIso);
  const offset = getPersianWeekdayIndex(anchor); // 0=Sat..6=Fri
  const saturday = subDays(anchor, offset);
  const days: JalaliCalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(saturday, i);
    const iso = dateToISO(d);
    days.push({
      iso,
      jYear: getYear(d),
      jMonth: getMonth(d),
      jDay: getDate(d),
      inCurrentMonth: true,
      isToday: iso === todayIso,
      weekdayIndex: i,
    });
  }
  return days;
}

export function shiftJalaliMonth(jYear: number, jMonth0: number, delta: number): { year: number; month: number } {
  const base = jalaliToDate(jYear, jMonth0, 1);
  const shifted = delta >= 0 ? addMonths(base, delta) : subMonths(base, Math.abs(delta));
  return { year: getYear(shifted), month: getMonth(shifted) };
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = toEnglishDigits(hhmm).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}
