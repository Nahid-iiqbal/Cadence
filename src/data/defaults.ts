import { DayMeta, Preferences, RoutineCategory, TaskTag } from '../types';

export const DAYS: DayMeta[] = [
  { index: 0, short: 'S', code: 'SAT', fullName: 'Saturday', date: '' },
  { index: 1, short: 'S', code: 'SUN', fullName: 'Sunday', date: '' },
  { index: 2, short: 'M', code: 'MON', fullName: 'Monday', date: '' },
  { index: 3, short: 'T', code: 'TUE', fullName: 'Tuesday', date: '' },
  { index: 4, short: 'W', code: 'WED', fullName: 'Wednesday', date: '' },
  { index: 5, short: 'T', code: 'THU', fullName: 'Thursday', date: '' },
  { index: 6, short: 'F', code: 'FRI', fullName: 'Friday', date: '' },
];

export const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

export const TASK_TAGS: { value: TaskTag; label: string }[] = [
  { value: 'Thesis', label: 'Thesis' },
  { value: 'Lab Report', label: 'Lab Report' },
  { value: 'LaTeX', label: 'LaTeX' },
  { value: 'Research', label: 'Research' },
  { value: 'Coursework', label: 'Coursework' },
  { value: 'Review', label: 'Review' },
  { value: 'Extra Class', label: 'Extra Class' },
  { value: 'Rescheduled', label: 'Rescheduled Class' },
];

export function getRoutineSlots(startHour: number, endHour: number) {
  const firstHour = Math.max(0, Math.min(23, Math.trunc(startHour)));
  const lastHour = Math.max(firstHour, Math.min(23, Math.trunc(endHour)));
  return Array.from({ length: lastHour - firstHour + 1 }, (_, index) => {
    const hour = firstHour + index;
    return { hour, label: String(hour % 12 || 12) };
  });
}

export const ROUTINE_SLOTS = getRoutineSlots(8, 16);

export const ROUTINE_CATEGORIES: Record<
  RoutineCategory,
  { label: string; dot: string; block: string }
> = {
  Theoretical: {
    label: 'Theory',
    dot: 'bg-light-outline dark:bg-dark-outline',
    block:
      'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant border-l-[3px] border-l-light-outline dark:border-l-dark-outline',
  },
  Sessional: {
    label: 'Sessional',
    dot: 'bg-success',
    block: 'bg-success/15 dark:bg-success/25 border-success border-l-[3px] border-l-success',
  },
  Tutorial: {
    label: 'Tutorial',
    dot: 'bg-warning',
    block: 'bg-warning/15 dark:bg-warning/25 border-warning border-l-[3px] border-l-warning',
  },
  Assessment: {
    label: 'Assessment',
    dot: 'bg-light-primary dark:bg-dark-primary',
    block:
      'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary border-l-[3px] border-l-light-primary dark:border-l-dark-primary',
  },
};

export const DEFAULT_PREFS: Preferences = {
  termLabel: '',
  weekStart: 'saturday',
  defaultView: 'hybrid',
  clock24: true,
  trackExtra: true,
  routineColors: true,
  routineTodayOnly: true,
  reminders: true,
  reminderLeadMinutes: 15,
  classWakeAlarmEnabled: false,
  classWakeMinutesBefore: 30,
  routineStartHour: 8,
  routineEndHour: 16,
};
