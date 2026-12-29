export type CalendarMode = 'hybrid' | 'hourly' | 'lists' | 'routine';
export type WeekStart = 'saturday' | 'sunday' | 'monday';
export type Route = 'calendar' | 'analytics' | 'settings' | 'ct-tracker' | 'tasks' | 'calendar-preview';
export type AnalyticsPeriod = 'week' | 'month' | 'term';

export type TaskTag =
  | 'Thesis'
  | 'Lab Report'
  | 'LaTeX'
  | 'Research'
  | 'Coursework'
  | 'Review'
  | 'Extra Class'
  | 'Rescheduled';

export type RoutineCategory = 'Theoretical' | 'Sessional' | 'Tutorial' | 'Assessment';

export interface DayMeta {
  index: number;
  short: string;
  code: string;
  fullName: string;
  date: string;
  isToday?: boolean;
}

export interface Task {
  id: string;
  day: number; // 0 = SAT .. 6 = FRI
  date?: string; // ISO YYYY-MM-DD (any date)
  hour: number | null; // null = all-day
  minuteOfDay?: number; // Optional for compatibility with existing tasks
  duration: string;
  title: string;
  tag: TaskTag;
  done: boolean;
}

export interface RoutineItem {
  id: string;
  day: number; // 0 = SAT .. 6 = FRI
  hour: number; // 8..16
  span: number; // positive whole hours
  minuteOfDay?: number;
  course: string;
  faculty: string;
  category: RoutineCategory;
  note: string;
}

export interface CourseCatalogEntry {
  id: string;
  code: string;
  name: string;
  faculty: string;
  room: string;
  span?: number;
}

export interface Preferences {
  termLabel: string;
  weekStart: WeekStart;
  defaultView: CalendarMode;
  clock24: boolean;
  trackExtra: boolean;
  routineColors: boolean;
  routineTodayOnly: boolean;
  reminders: boolean;
  reminderLeadMinutes: number;
  classWakeAlarmEnabled: boolean;
  classWakeMinutesBefore: number;
  routineStartHour: number;
  routineEndHour: number;
}

export type CtStatus = 'done' | 'scheduled' | 'pending';

export interface CtEntry {
  status: CtStatus;
  score: number | null;
  note: string;
}

export interface CtCourse {
  id: string;
  code: string;
  name?: string;
  faculty?: string;
  cts: CtEntry[];
}

export type ReminderKind = 'pre' | 'post';

export interface ReminderToast {
  id: string;
  taskId?: string;
  kind?: ReminderKind;
  title: string;
  subtitle: string;
}

export type ActivityKind = 'rescheduled' | 'extra' | 'done' | 'routine';

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  title: string;
  subtitle: string;
  badge: string;
}
