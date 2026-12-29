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

export const ROUTINE_SLOTS = [
  { hour: 8, label: '8' },
  { hour: 9, label: '9' },
  { hour: 10, label: '10' },
  { hour: 11, label: '11' },
  { hour: 12, label: '12' },
  { hour: 13, label: '1' },
  { hour: 14, label: '2' },
  { hour: 15, label: '3' },
  { hour: 16, label: '4' },
];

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
};
