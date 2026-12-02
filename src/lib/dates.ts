import {
  addDays,
  differenceInCalendarDays,
  differenceInMinutes,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  set,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import type { FamilyEvent } from './types';
import { getBcp47, getLocale, t, type Locale, type MessageKey } from './i18n';

export const WEEKDAY_MON = ['一', '二', '三', '四', '五', '六', '日'];
export const WEEKDAY_FULL = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export function weekdayShort(index: number, locale: Locale = getLocale()): string {
  return t(`date.weekdayShort.${index}` as MessageKey, undefined, locale);
}

export function weekdayFull(index: number, locale: Locale = getLocale()): string {
  return t(`date.weekdayFull.${index}` as MessageKey, undefined, locale);
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export function uid(prefix = 'x'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function weekStart(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}

export function weekDays(anchor: Date): Date[] {
  const start = weekStart(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Monday-first index: Mon = 0 … Sun = 6. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function monthWeeks(anchor: Date): Date[][] {
  const first = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
  const last = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 });
  const weeks: Date[][] = [];
  let cursor = first;
  while (!isAfter(cursor, last)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

export function dayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function iso(date: Date): string {
  return date.toISOString();
}

export function atTime(day: Date, hours: number, minutes = 0): Date {
  return set(day, { hours, minutes, seconds: 0, milliseconds: 0 });
}

export function isToday(date: Date, now = new Date()): boolean {
  return isSameDay(date, now);
}

export function isWeekend(date: Date): boolean {
  const d = date.getDay();
  return d === 0 || d === 6;
}

export function formatTime(value: string | Date): string {
  const d = typeof value === 'string' ? parseISO(value) : value;
  return format(d, 'HH:mm');
}

export function formatMonthDay(date: Date | string, locale: Locale = getLocale()): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (locale === 'zh' || locale === 'ja') return format(d, 'M月d日');
  return new Intl.DateTimeFormat(getBcp47(locale), { month: 'short', day: 'numeric' }).format(d);
}

export function formatMonth(date: Date, locale: Locale = getLocale()): string {
  if (locale === 'zh') return `${date.getMonth() + 1} 月`;
  if (locale === 'ja') return `${date.getMonth() + 1}月`;
  return capitalize(new Intl.DateTimeFormat(getBcp47(locale), { month: 'short' }).format(date));
}

export function formatMonthYear(date: Date, locale: Locale = getLocale()): string {
  if (locale === 'zh') return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
  if (locale === 'ja') return `${date.getFullYear()}年${date.getMonth() + 1}月`;
  return capitalize(new Intl.DateTimeFormat(getBcp47(locale), { month: 'long', year: 'numeric' }).format(date));
}

export function formatWeekRange(anchor: Date, locale: Locale = getLocale()): string {
  const days = weekDays(anchor);
  const first = days[0]!;
  const last = days[6]!;
  if (locale === 'zh') {
    if (first.getMonth() === last.getMonth()) {
      return `${first.getMonth() + 1} 月 ${first.getDate()} – ${last.getDate()} 日`;
    }
    return `${first.getMonth() + 1} 月 ${first.getDate()} 日 – ${last.getMonth() + 1} 月 ${last.getDate()} 日`;
  }
  if (locale === 'ja') {
    if (first.getMonth() === last.getMonth()) {
      return `${first.getMonth() + 1}月${first.getDate()}日 – ${last.getDate()}日`;
    }
    return `${first.getMonth() + 1}月${first.getDate()}日 – ${last.getMonth() + 1}月${last.getDate()}日`;
  }
  const fmt = new Intl.DateTimeFormat(getBcp47(locale), { month: 'short', day: 'numeric' });
  if (typeof fmt.formatRange === 'function') {
    return fmt.formatRange(first, last);
  }
  return `${fmt.format(first)} – ${fmt.format(last)}`;
}

export function greeting(now = new Date(), locale: Locale = getLocale()): string {
  const h = now.getHours();
  if (h < 5) return t('date.greeting.night', undefined, locale);
  if (h < 11) return t('date.greeting.morning', undefined, locale);
  if (h < 14) return t('date.greeting.noon', undefined, locale);
  if (h < 18) return t('date.greeting.afternoon', undefined, locale);
  return t('date.greeting.evening', undefined, locale);
}

export function relativeDayLabel(target: Date, now = new Date(), locale: Locale = getLocale()): string {
  const diff = differenceInCalendarDays(startOfDay(target), startOfDay(now));
  if (diff === 0) return t('date.today', undefined, locale);
  if (diff === 1) return t('date.tomorrow', undefined, locale);
  if (diff === 2) return t('date.dayAfterTomorrow', undefined, locale);
  if (diff === -1) return t('date.yesterday', undefined, locale);
  if (diff > 2 && diff < 7) return t('date.daysLater', { n: diff }, locale);
  return formatMonthDay(target, locale);
}

export function countdownLabel(target: Date, now = new Date(), locale: Locale = getLocale()): string {
  const diff = differenceInCalendarDays(startOfDay(target), startOfDay(now));
  if (diff <= 0) return t('date.countdown.today', undefined, locale);
  if (diff === 1) return t('date.countdown.tomorrow', undefined, locale);
  if (diff < 7) return t('date.countdown.days', { n: diff }, locale);
  if (diff < 30) return t('date.countdown.weeks', { n: Math.ceil(diff / 7) }, locale);
  return t('date.countdown.months', { n: Math.round(diff / 30) }, locale);
}

export function eventStart(event: FamilyEvent): Date {
  return parseISO(event.start);
}

export function eventEnd(event: FamilyEvent): Date {
  return parseISO(event.end);
}

export function isEventOnDay(event: FamilyEvent, day: Date): boolean {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = addDays(startOfDay(day), 1).getTime();
  const start = eventStart(event).getTime();
  const end = Math.max(eventEnd(event).getTime(), start + 1);
  return start < dayEnd && end > dayStart;
}

export function eventsOnDay(events: FamilyEvent[], day: Date): FamilyEvent[] {
  return events
    .filter((event) => !event.deletedAt && isEventOnDay(event, day))
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return eventStart(a).getTime() - eventStart(b).getTime();
    });
}

export function formatEventWhen(event: FamilyEvent, now = new Date(), locale: Locale = getLocale()): string {
  const start = eventStart(event);
  const end = eventEnd(event);
  const dayLabel = isToday(start, now)
    ? t('date.today', undefined, locale)
    : `${formatMonthDay(start, locale)} ${weekdayFull(weekdayIndex(start), locale)}`;
  if (event.allDay) {
    const lastDay = addDays(startOfDay(end), end.getTime() === startOfDay(end).getTime() ? -1 : 0);
    if (differenceInCalendarDays(lastDay, start) > 0) {
      return t(
        'date.allDayRange',
        { start: formatMonthDay(start, locale), end: formatMonthDay(lastDay, locale) },
        locale,
      );
    }
    return t('date.allDaySingle', { day: dayLabel }, locale);
  }
  return t('date.eventTimeRange', { day: dayLabel, start: formatTime(start), end: formatTime(end) }, locale);
}

export function formatCountdown(event: FamilyEvent, now = new Date(), locale: Locale = getLocale()): string {
  const start = eventStart(event);
  if (isBefore(start, now) && isAfter(eventEnd(event), now)) return t('date.ongoing', undefined, locale);
  return countdownLabel(start, now, locale);
}

export function formatDuration(minutes: number, locale: Locale = getLocale()): string {
  if (minutes < 60) return t('date.durationMinutes', { n: Math.round(minutes) }, locale);
  const hours = minutes / 60;
  return t('date.durationHours', { n: Number.isInteger(hours) ? hours : hours.toFixed(1) }, locale);
}

export function minutesBetween(start: string | Date, end: string | Date): number {
  const a = typeof start === 'string' ? parseISO(start) : start;
  const b = typeof end === 'string' ? parseISO(end) : end;
  return Math.max(0, differenceInMinutes(b, a));
}

export function dateInputValue(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function timeInputValue(date: Date): string {
  return format(date, 'HH:mm');
}

export function toDateTime(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0, 0, 0);
}

export function addMonthsSafe(date: Date, amount: number): Date {
  const target = new Date(date);
  const day = target.getDate();
  target.setDate(1);
  target.setMonth(target.getMonth() + amount);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, maxDay));
  return target;
}

export function upcomingDays(from: Date, count: number): Date[] {
  const start = startOfDay(from);
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}
