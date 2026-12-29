import { DAYS } from '../data/defaults';
import { DayMeta, RoutineItem, Task, WeekStart } from '../types';
import { getSyncedNow } from './timeSync';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

export function getDayIndexFromIso(iso: string): number {
  const dt = parseIsoDate(iso);
  // JS getDay(): 0=Sun..6=Sat -> our index: 0=Sat, 1=Sun, ..., 6=Fri
  return (dt.getDay() + 1) % 7;
}

export function getTodayIso(now: Date = getSyncedNow()): string {
  return toIsoDate(now);
}

export function getSaturdayStartIso(ref: Date = getSyncedNow()): string {
  const dayIndex = (ref.getDay() + 1) % 7; // Sat=0 .. Fri=6
  return addDaysIso(toIsoDate(ref), -dayIndex);
}

// Dynamic live defaults anchored to the current synced device/online clock
export const TODAY_ISO: string = getTodayIso();
export const BASE_WEEK_START_ISO: string = getSaturdayStartIso();

export function getIsoForWeekStart(
  weekOffset: number,
  weekStart: WeekStart,
  todayIso: string = getTodayIso()
): string {
  const ref = parseIsoDate(todayIso);
  const startDayJs = weekStart === 'saturday' ? 6 : weekStart === 'sunday' ? 0 : 1;
  const diff = (ref.getDay() - startDayJs + 7) % 7;
  const currentStart = addDaysIso(todayIso, -diff);
  return addDaysIso(currentStart, weekOffset * 7);
}

export function getWeekDays(
  weekOffset: number,
  weekStart: WeekStart,
  todayIso: string = getTodayIso()
): (DayMeta & { iso: string })[] {
  const startIso = getIsoForWeekStart(weekOffset, weekStart, todayIso);
  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysIso(startIso, i);
    const dt = parseIsoDate(iso);
    const jsDay = dt.getDay();
    const dayIndex = (jsDay + 1) % 7;
    const code = SHORT_DAYS[jsDay];
    const month = SHORT_MONTHS[dt.getMonth()];
    const dateNum = String(dt.getDate());
    const isToday = iso === todayIso;
    return {
      index: dayIndex,
      short: code[0],
      code,
      fullName: `${FULL_DAYS[jsDay]} ${month} ${dateNum}${isToday ? ' · Today' : ''}`,
      date: dateNum,
      isToday,
      iso,
    };
  });
}

export function getWeekRangeLabel(days: { iso: string }[]): string {
  if (days.length === 0) return '';
  const first = parseIsoDate(days[0].iso);
  const last = parseIsoDate(days[days.length - 1].iso);
  const fm = SHORT_MONTHS[first.getMonth()];
  const lm = SHORT_MONTHS[last.getMonth()];
  if (first.getMonth() === last.getMonth()) {
    return `${fm} ${first.getDate()}–${last.getDate()}`;
  }
  return `${fm} ${first.getDate()}–${lm} ${last.getDate()}`;
}

export function getWeekHeadingLabel(days: { iso: string }[]): string {
  if (days.length === 0) return 'This Week';
  const first = parseIsoDate(days[0].iso);
  return `Week of ${SHORT_MONTHS[first.getMonth()]} ${first.getDate()}`;
}

export function formatShortDate(iso: string): string {
  const dt = parseIsoDate(iso);
  return `${SHORT_DAYS[dt.getDay()]} ${SHORT_MONTHS[dt.getMonth()]} ${dt.getDate()}`;
}

export function getTaskIso(task: Task, refSatIso: string = getSaturdayStartIso()): string {
  if (task.date && /^\d{4}-\d{2}-\d{2}$/.test(task.date)) return task.date;
  const fallbackDay = typeof task.day === 'number' && task.day >= 0 && task.day <= 6 ? task.day : 0;
  return addDaysIso(refSatIso, fallbackDay);
}

export function getOrderedDays(weekStart: WeekStart): DayMeta[] {
  const offset = weekStart === 'saturday' ? 0 : weekStart === 'sunday' ? 1 : 2;
  return [...DAYS.slice(offset), ...DAYS.slice(0, offset)];
}

export function formatHour(hour: number, clock24: boolean): string {
  if (clock24) {
    return `${hour < 10 ? '0' : ''}${hour}:00`;
  }
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${suffix}`;
}

export function formatTimeMinutes(minutes: number, clock24: boolean): string {
  const normalizedMinutes = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(normalizedMinutes / 60);
  const minute = normalizedMinutes % 60;
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  if (clock24) return time;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getTaskStartMinutes(task: Task): number {
  return task.minuteOfDay ?? (task.hour ?? 0) * 60;
}

export function getTaskSortMinutes(task: Task): number {
  return task.hour === null ? 1440 : getTaskStartMinutes(task);
}

export function formatTaskTime(task: Task, clock24: boolean): string {
  return formatTimeMinutes(getTaskStartMinutes(task), clock24);
}

export function formatClockTime(date: Date, clock24: boolean): string {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  if (clock24) {
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export function formatSlotRange(hour: number, durationHours: number, clock24: boolean): string {
  return `${formatHour(hour, clock24)}–${formatHour(hour + durationHours, clock24)}`;
}

export function getTaskDurationLabel(task: Task, clock24: boolean): string {
  if (task.hour === null) return 'All-day';
  if (task.minuteOfDay !== undefined) {
    const startMinutes = getTaskStartMinutes(task);
    return `${formatTimeMinutes(startMinutes, clock24)}–${formatTimeMinutes(startMinutes + 60, clock24)}`;
  }
  if (clock24) return task.duration;
  return formatSlotRange(task.hour, 1, false);
}

export function countUniqueCourses(routines: RoutineItem[]): number {
  const codes = new Set(
    routines.map((r) => r.course.replace(/\s*\([^)]*\)\s*/g, '').trim().toUpperCase())
  );
  return codes.size;
}
