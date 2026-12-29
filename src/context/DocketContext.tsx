import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DAYS,
  DEFAULT_PREFS,
} from '../data/defaults';
import {
  ActivityEvent,
  CalendarMode,
  CourseCatalogEntry,
  CtCourse,
  CtEntry,
  Preferences,
  ReminderToast,
  Route,
  RoutineCategory,
  RoutineItem,
  Task,
  TaskTag,
} from '../types';
import {
  formatHour,
  formatTaskTime,
  formatShortDate,
  formatTimeMinutes,
  getDayIndexFromIso,
  getSaturdayStartIso,
  getTaskSortMinutes,
  getTaskStartMinutes,
  getTaskIso,
  getTodayIso,
} from '../utils/date';
import {
  getCachedTimeSource,
  getSyncedNow,
  syncTimeWithInternet,
  TimeSyncSource,
} from '../utils/timeSync';
import {
  checkNotificationPermission,
  checkExactAlarmPermission,
  checkClassAlarmFullScreenPermission,
  ExactAlarmPermissionState,
  getNotificationPermission,
  initNativeNotifications,
  isNativeAndroid,
  PermissionState,
  requestClassAlarmFullScreenPermission as requestClassAlarmFullScreenPermissionUtil,
  requestExactAlarmPermission,
  requestNotificationPermission,
  sendPhoneNotification,
  supportsPersistentClassAlarms,
  syncNativeClassWakeAlarms,
  syncNativeTaskNotifications,
} from '../utils/notifications';

const KEYS = {
  tasks: 'cadence_academic_docs_v3',
  routines: 'cadence_academic_routine_v7',
  courseCatalog: 'cadence_course_catalog_v1',
  prefs: 'docket_prefs',
  theme: 'cadence_theme',
  activity: 'docket_activity_v1',
  notified: 'cadence_notified_v1',
  notificationPrompted: 'cadence_notification_prompted_v1',
  exactAlarmPrompted: 'cadence_exact_alarm_prompted_v1',
  ctCourses: 'docket_ct_tracker_v2',
};

const SEEDED_IDS = {
  tasks: new Set(Array.from({ length: 14 }, (_, index) => `t${index + 1}`)),
  routines: new Set([
    'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r10', 'r11',
    'r12', 'r13', 'r14', 'r15', 'r17', 'r18', 'r19', 'r20',
  ]),
  activity: new Set(['a1', 'a2', 'a3', 'a4']),
  ctCourses: new Set(['c1', 'c2', 'c3', 'c4', 'c5']),
};

let seq = 0;
function makeId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now()}-${seq}`;
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`Unable to read ${key} from local storage`, error);
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Unable to save ${key} to local storage`, error);
    return false;
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface DocketContextValue {
  route: Route;
  navigate: (next: Route) => void;
  storageSaveError: boolean;
  nativeReminderSyncError: boolean;
  tasks: Task[];
  visibleTasks: Task[];
  routines: RoutineItem[];
  courseCatalog: CourseCatalogEntry[];
  addCatalogCourse: (input: Omit<CourseCatalogEntry, 'id'>) => void;
  updateCatalogCourse: (id: string, input: Omit<CourseCatalogEntry, 'id'>) => void;
  deleteCatalogCourse: (id: string) => void;
  prefs: Preferences;
  darkMode: boolean;
  activity: ActivityEvent[];
  activeMode: CalendarMode;
  setActiveMode: (mode: CalendarMode) => void;
  selectedDay: number;
  setSelectedDay: (day: number) => void;
  toggleTask: (id: string) => void;
  addTask: (input: { title: string; tag: TaskTag; day: number; date?: string; hour: number | null; minuteOfDay: number | null }) => void;
  updateTask: (
    id: string,
    input: { title: string; tag: TaskTag; day: number; date?: string; hour: number | null; minuteOfDay: number | null }
  ) => void;
  deleteTask: (id: string) => void;
  clearCompleted: () => number;
  addRoutine: (input: {
    course: string;
    faculty: string;
    note: string;
    day: number;
    hour: number;
    minuteOfDay: number;
    span: number;
    category: RoutineCategory;
  }) => void;
  updateRoutine: (
    id: string,
    input: {
      course: string;
      faculty: string;
      note: string;
      day: number;
      hour: number;
      minuteOfDay: number;
      span: number;
      category: RoutineCategory;
    }
  ) => void;
  deleteRoutine: (id: string) => void;
  updatePrefs: (patch: Partial<Preferences>) => void;
  toggleDarkMode: () => void;
  resetAll: () => void;
  notificationPermission: PermissionState;
  exactAlarmPermission: ExactAlarmPermissionState | null;
  fullScreenAlarmPermission: boolean | null;
  enableNotifications: () => Promise<PermissionState>;
  enableClassWakeNotifications: () => Promise<PermissionState>;
  enableExactAlarms: () => Promise<ExactAlarmPermissionState>;
  requestClassAlarmFullScreenPermission: () => Promise<boolean>;
  sendTestReminder: (kind?: 'pre' | 'post') => Promise<boolean>;
  activeReminder: ReminderToast | null;
  dismissReminder: () => void;
  canInstall: boolean;
  installApp: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  shouldOpenAddModal: boolean;
  clearOpenAddModal: () => void;
  rescheduleTaskId: string | null;
  requestReschedule: (taskId: string) => void;
  clearRescheduleTaskId: () => void;
  ctCourses: CtCourse[];
  updateCtEntry: (courseId: string, ctIdx: number, entry: CtEntry) => void;
  resetCtEntry: (courseId: string, ctIdx: number) => void;
  addCtEntry: (courseId: string) => void;
  addCtCourse: (code: string, faculty?: string, name?: string) => void;
  now: Date;
  todayIso: string;
  todayIndex: number;
  timeSyncSource: TimeSyncSource;
  syncTimeNow: () => Promise<TimeSyncSource>;
}

const DocketContext = createContext<DocketContextValue | null>(null);

function parseHashIntent(): {
  route: Route;
  openAdd?: boolean;
  mode?: CalendarMode;
  action?: 'complete' | 'reschedule';
  taskId?: string;
} {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const lower = raw.toLowerCase();
  if (lower.startsWith('reschedule/')) {
    return { route: 'calendar', action: 'reschedule', taskId: decodeURIComponent(raw.slice(11)) };
  }
  if (lower.startsWith('complete/')) {
    return { route: 'calendar', action: 'complete', taskId: decodeURIComponent(raw.slice(9)) };
  }
  if (lower === 'analytics') return { route: 'analytics' };
  if (lower === 'settings') return { route: 'settings' };
  if (lower === 'ct-tracker') return { route: 'ct-tracker' };
  if (lower === 'tasks') return { route: 'tasks' };
  if (lower === 'calendar-preview') return { route: 'calendar-preview' };
  if (lower === 'add') return { route: 'calendar', openAdd: true };
  if (lower === 'routine') return { route: 'calendar', mode: 'routine' };
  return { route: 'calendar' };
}

export const DocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialIntent = useMemo(() => parseHashIntent(), []);
  const [route, setRoute] = useState<Route>(initialIntent.route);
  const [shouldOpenAddModal, setShouldOpenAddModal] = useState<boolean>(
    Boolean(initialIntent.openAdd)
  );
  const [rescheduleTaskId, setRescheduleTaskId] = useState<string | null>(
    initialIntent.action === 'reschedule' && initialIntent.taskId ? initialIntent.taskId : null
  );
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = readStorage<Task[] | null>(KEYS.tasks, null);
    return Array.isArray(saved) ? saved.filter((task) => !SEEDED_IDS.tasks.has(task.id)) : [];
  });
  const [routines, setRoutines] = useState<RoutineItem[]>(() => {
    const saved = readStorage<RoutineItem[] | null>(KEYS.routines, null);
    return Array.isArray(saved)
      ? saved.filter((routine) => !SEEDED_IDS.routines.has(routine.id))
      : [];
  });
  const [courseCatalog, setCourseCatalog] = useState<CourseCatalogEntry[]>(() => {
    const saved = readStorage<
      (CourseCatalogEntry & { hour?: number; minuteOfDay?: number; day?: number })[] | null
    >(KEYS.courseCatalog, null);
    return Array.isArray(saved)
      ? dedupeById(
          saved.map(({ hour: _hour, minuteOfDay: _minuteOfDay, day: _day, ...course }) => course)
        )
      : [];
  });
  const [prefs, setPrefs] = useState<Preferences>(() => {
    const saved = readStorage<Partial<Preferences>>(KEYS.prefs, {});
    return {
      ...DEFAULT_PREFS,
      ...saved,
      termLabel: saved.termLabel === 'Fall 2026 Semester' ? '' : saved.termLabel ?? '',
    };
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(KEYS.theme);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
      return true;
    } catch {
      return true;
    }
  });
  const [activity, setActivity] = useState<ActivityEvent[]>(() => {
    const saved = readStorage<ActivityEvent[] | null>(KEYS.activity, null);
    return Array.isArray(saved)
      ? dedupeById(saved.filter((event) => !SEEDED_IDS.activity.has(event.id)))
      : [];
  });
  const [ctCourses, setCtCourses] = useState<CtCourse[]>(() => {
    const saved = readStorage<CtCourse[] | null>(KEYS.ctCourses, null);
    return Array.isArray(saved)
      ? saved.filter((course) => !SEEDED_IDS.ctCourses.has(course.id))
      : [];
  });
  const [activeMode, setActiveMode] = useState<CalendarMode>(
    () => initialIntent.mode ?? prefs.defaultView
  );
  const [now, setNow] = useState<Date>(() => getSyncedNow());
  const [timeSyncSource, setTimeSyncSource] = useState<TimeSyncSource>(() => getCachedTimeSource());
  const todayIso = useMemo(() => getTodayIso(now), [now]);
  const todayIndex = useMemo(() => getDayIndexFromIso(todayIso), [todayIso]);
  const [selectedDay, setSelectedDay] = useState<number>(() => getDayIndexFromIso(getTodayIso()));
  const [notificationPermission, setNotificationPermission] = useState<PermissionState>(() =>
    getNotificationPermission()
  );
  const [failedStorageKeys, setFailedStorageKeys] = useState<Set<string>>(() => new Set());
  const [nativeReminderSyncError, setNativeReminderSyncError] = useState(false);
  const [exactAlarmPermission, setExactAlarmPermission] = useState<ExactAlarmPermissionState | null>(
    () => (isNativeAndroid() ? null : 'unsupported')
  );
  const [fullScreenAlarmPermission, setFullScreenAlarmPermission] = useState<boolean | null>(
    () => (supportsPersistentClassAlarms() ? null : false)
  );
  const [activeReminder, setActiveReminder] = useState<ReminderToast | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const notifiedRef = useRef<Set<string>>(
    new Set(readStorage<string[]>(KEYS.notified, []))
  );
  const notificationPromptRequestedRef = useRef(false);
  const exactAlarmPromptRequestedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const nativeReminderSyncQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!supportsPersistentClassAlarms()) return;
    let active = true;
    const refreshFullScreenPermission = () => {
      void checkClassAlarmFullScreenPermission()
        .then((granted) => {
          if (active) setFullScreenAlarmPermission(granted);
        })
        .catch((error: unknown) => {
          console.error('Unable to check full-screen alarm access', error);
        });
    };
    refreshFullScreenPermission();
    window.addEventListener('focus', refreshFullScreenPermission);
    document.addEventListener('visibilitychange', refreshFullScreenPermission);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshFullScreenPermission);
      document.removeEventListener('visibilitychange', refreshFullScreenPermission);
    };
  }, []);

  const persistStorage = useCallback((key: string, value: unknown) => {
    const saved = writeStorage(key, value);
    setFailedStorageKeys((current) => {
      const alreadyFailed = current.has(key);
      if (alreadyFailed === !saved) return current;
      const next = new Set(current);
      if (saved) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const intent = parseHashIntent();
      setRoute(intent.route);
      if (intent.openAdd) setShouldOpenAddModal(true);
      if (intent.mode) setActiveMode(intent.mode);
      if (intent.action === 'reschedule' && intent.taskId) {
        setRescheduleTaskId(intent.taskId);
      }
      if (intent.action === 'complete' && intent.taskId) {
        setTasks((prev) => prev.map((t) => (t.id === intent.taskId ? { ...t, done: true } : t)));
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Initialize notification permission, native listeners, and the SW action bridge
  useEffect(() => {
    let cleanup: () => void = () => {};
    const initializePermission = async () => {
      let permission = await checkNotificationPermission();
      if (isNativeAndroid() && permission === 'default' && !notificationPromptRequestedRef.current) {
        notificationPromptRequestedRef.current = true;
        if (!readStorage<boolean>(KEYS.notificationPrompted, false)) {
          persistStorage(KEYS.notificationPrompted, true);
          permission = await requestNotificationPermission();
        }
      }
      setNotificationPermission(permission);
      if (
        !isNativeAndroid() ||
        permission !== 'granted' ||
        (!prefs.reminders && !prefs.classWakeAlarmEnabled)
      ) {
        return;
      }

      const exactAlarmPermission = await checkExactAlarmPermission();
      setExactAlarmPermission(exactAlarmPermission);
      if (exactAlarmPermission === 'granted' || exactAlarmPromptRequestedRef.current) return;

      exactAlarmPromptRequestedRef.current = true;
      if (readStorage<boolean>(KEYS.exactAlarmPrompted, false)) return;
      persistStorage(KEYS.exactAlarmPrompted, true);
      setExactAlarmPermission(await requestExactAlarmPermission());
    };
    void initializePermission();

    if (isNativeAndroid()) {
      void initNativeNotifications((action, taskId) => {
        if (action === 'complete') {
          setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done: true } : t)));
        } else if (action === 'reschedule') {
          setRoute('calendar');
          setRescheduleTaskId(taskId);
        }
      }).then((fn) => {
        cleanup = fn;
      });
    }

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NOTIFICATION_ACTION' && event.data.taskId) {
        const { action, taskId } = event.data as { action: 'complete' | 'reschedule'; taskId: string };
        if (action === 'complete') {
          setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done: true } : t)));
        } else if (action === 'reschedule') {
          setRoute('calendar');
          setRescheduleTaskId(taskId);
        }
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    return () => {
      cleanup();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [persistStorage]);

  // Keep native scheduled notifications synced with tasks and recurring class alarms.
  useEffect(() => {
    if (!isNativeAndroid()) return;
    let active = true;
    const syncPromise = nativeReminderSyncQueueRef.current.then(() =>
      Promise.all([
        syncNativeTaskNotifications(
          tasks,
          prefs.reminders,
          prefs.reminderLeadMinutes || 15,
          prefs.clock24
        ),
        syncNativeClassWakeAlarms(
          routines,
          prefs.classWakeAlarmEnabled,
          prefs.classWakeMinutesBefore,
          prefs.clock24
        ),
      ]).then(() => undefined)
    );
    nativeReminderSyncQueueRef.current = syncPromise.catch((error: unknown) => {
      console.error('Unable to sync task reminders', error);
    });
    void syncPromise.then(() => {
      if (active) setNativeReminderSyncError(false);
    }).catch(() => {
      if (!active) return;
      setNativeReminderSyncError(true);
    });
    return () => {
      active = false;
    };
  }, [
    tasks,
    routines,
    prefs.reminders,
    prefs.reminderLeadMinutes,
    prefs.classWakeAlarmEnabled,
    prefs.classWakeMinutesBefore,
    prefs.clock24,
    notificationPermission,
  ]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    persistStorage(KEYS.theme, darkMode ? 'dark' : 'light');
  }, [darkMode, persistStorage]);

  useEffect(() => {
    persistStorage(KEYS.tasks, tasks);
  }, [tasks, persistStorage]);

  useEffect(() => {
    persistStorage(KEYS.routines, routines);
  }, [routines, persistStorage]);

  useEffect(() => {
    persistStorage(KEYS.courseCatalog, courseCatalog);
  }, [courseCatalog, persistStorage]);

  useEffect(() => {
    persistStorage(KEYS.prefs, prefs);
  }, [prefs, persistStorage]);

  useEffect(() => {
    persistStorage(KEYS.activity, activity);
  }, [activity, persistStorage]);

  useEffect(() => {
    persistStorage(KEYS.ctCourses, ctCourses);
  }, [ctCourses, persistStorage]);

  const showReminderToast = (reminder: ReminderToast) => {
    setActiveReminder(reminder);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setActiveReminder(null);
    }, 9000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const syncOnce = async () => {
      const result = await syncTimeWithInternet();
      setTimeSyncSource(result.source);
      setNow(getSyncedNow(result.offsetMs));
    };
    void syncOnce();

    const tick = window.setInterval(() => setNow(getSyncedNow()), 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setNow(getSyncedNow());
        void syncOnce();
      }
    };
    const onOnline = () => void syncOnce();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const syncTimeNow = async (): Promise<TimeSyncSource> => {
    const result = await syncTimeWithInternet();
    setTimeSyncSource(result.source);
    setNow(getSyncedNow(result.offsetMs));
    return result.source;
  };

  // Periodic task reminder scheduler (web fallback while app/tab is open)
  useEffect(() => {
    if (!prefs.reminders || isNativeAndroid()) return;

    const checkUpcoming = () => {
      const current = getSyncedNow();
      const currentIso = getTodayIso(current);
      const currentSat = getSaturdayStartIso(current);
      const nowMinutes = current.getHours() * 60 + current.getMinutes();
      const lead = prefs.reminderLeadMinutes || 15;
      const dateKey = currentIso;

      tasks.forEach((task) => {
        if (task.done || getTaskIso(task, currentSat) !== currentIso || task.hour === null) return;
        const startMinutes = getTaskStartMinutes(task);
        const endMinutes = startMinutes + 60;

        // 1. Pre-task reminder (before start, configured lead time)
        const diffPre = startMinutes - nowMinutes;
        if (diffPre > 0 && diffPre <= lead) {
          const preKey = `${dateKey}:${task.id}:pre:${lead}`;
          if (!notifiedRef.current.has(preKey)) {
            notifiedRef.current.add(preKey);
            persistStorage(KEYS.notified, Array.from(notifiedRef.current).slice(-60));
            const subtitle = `Starts in ${diffPre} min · ${formatTaskTime(task, prefs.clock24)}`;
            showReminderToast({
              id: makeId('rem'),
              taskId: task.id,
              kind: 'pre',
              title: task.title,
              subtitle,
            });
            void sendPhoneNotification({
              title: `Upcoming · ${task.title}`,
              body: subtitle,
              tag: `${task.id}-pre`,
              kind: 'pre',
              taskId: task.id,
              url: `/#/reschedule/${encodeURIComponent(task.id)}`,
            });
          }
        }

        // 2. Post-task reminder (after task time ends)
        const diffPost = nowMinutes - endMinutes;
        if (diffPost >= 0 && diffPost <= 30) {
          const postKey = `${dateKey}:${task.id}:post`;
          if (!notifiedRef.current.has(postKey)) {
            notifiedRef.current.add(postKey);
            persistStorage(KEYS.notified, Array.from(notifiedRef.current).slice(-60));
            const subtitle = `Finished ${formatTimeMinutes(endMinutes, prefs.clock24)}? Mark complete or reschedule.`;
            showReminderToast({
              id: makeId('rem'),
              taskId: task.id,
              kind: 'post',
              title: task.title,
              subtitle,
            });
            void sendPhoneNotification({
              title: `Time's up · ${task.title}`,
              body: subtitle,
              tag: `${task.id}-post`,
              kind: 'post',
              taskId: task.id,
              url: `/#/reschedule/${encodeURIComponent(task.id)}`,
            });
          }
        }
      });
    };

    checkUpcoming();
    const interval = window.setInterval(checkUpcoming, 15000);
    return () => window.clearInterval(interval);
  }, [tasks, prefs.reminders, prefs.reminderLeadMinutes, prefs.clock24, persistStorage]);

  const navigate = (next: Route) => {
    setRoute(next);
    window.location.hash = next === 'calendar' ? '/' : `/${next}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const navigateHome = () => {
      setRoute('calendar');
      window.location.hash = '/';
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const appWindow = window as Window & { CadenceBackToHome?: () => void };
    appWindow.CadenceBackToHome = navigateHome;
    return () => {
      if (appWindow.CadenceBackToHome === navigateHome) {
        delete appWindow.CadenceBackToHome;
      }
    };
  }, []);

  useEffect(() => {
    const bridge = (window as Window & {
      CadenceWidgetBridge?: { onRouteChanged: (nextRoute: Route) => void };
    }).CadenceWidgetBridge;
    bridge?.onRouteChanged(route);
  }, [route]);

  const pushActivity = (event: Omit<ActivityEvent, 'id'>) => {
    setActivity((prev) => [{ ...event, id: makeId('a') }, ...prev].slice(0, 12));
  };

  const visibleTasks = useMemo(() => {
    if (prefs.trackExtra) return tasks;
    return tasks.filter((t) => t.tag !== 'Extra Class' && t.tag !== 'Rescheduled');
  }, [tasks, prefs.trackExtra]);

  // Consume task toggles triggered directly from the Android home-screen widget
  useEffect(() => {
    const consume = () => {
      const bridge = (window as unknown as {
        CadenceWidgetBridge?: { consumePendingTaskToggles?: () => string };
      }).CadenceWidgetBridge;
      if (!bridge?.consumePendingTaskToggles) return;
      try {
        const raw = bridge.consumePendingTaskToggles();
        const toggles = JSON.parse(raw) as Record<string, boolean>;
        if (toggles && typeof toggles === 'object' && Object.keys(toggles).length > 0) {
          setTasks((prev) =>
            prev.map((t) =>
              Object.prototype.hasOwnProperty.call(toggles, t.id)
                ? { ...t, done: Boolean(toggles[t.id]) }
                : t
            )
          );
        }
      } catch {
        // ignore bridge parse errors
      }
    };
    consume();
    const onVisible = () => {
      if (document.visibilityState === 'visible') consume();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // Keep native Android home-screen widget synced with tasks & routine
  useEffect(() => {
    const bridge = (window as unknown as {
      CadenceWidgetBridge?: { syncTasks: (payload: string) => void };
    }).CadenceWidgetBridge;
    if (!bridge) return;
    const satIso = getSaturdayStartIso(now);
    const widgetTasks = [...visibleTasks].sort((a, b) => {
      const da = getTaskIso(a, satIso);
      const db = getTaskIso(b, satIso);
      if (da !== db) return da.localeCompare(db);
      return getTaskSortMinutes(a) - getTaskSortMinutes(b);
    });
    const pendingCount = widgetTasks.filter((t) => !t.done).length;
    const shownItems = widgetTasks.slice(0, 3);
    const moreCount = Math.max(0, widgetTasks.length - shownItems.length);

    const gridDayIndices = [0, 1, 2, 3, 4];
    [5, 6].forEach((idx) => {
      if (routines.some((r) => r.day === idx)) gridDayIndices.push(idx);
    });
    const routineGrid = gridDayIndices.map((dayIdx) => {
      const items = routines
        .filter((r) => r.day === dayIdx)
        .sort((a, b) => (a.minuteOfDay ?? a.hour * 60) - (b.minuteOfDay ?? b.hour * 60))
        .map((r) => ({
          hour: r.hour,
          span: Math.max(1, Math.min(3, r.span || 1)),
          code: r.course.split('·')[0].trim(),
          category: r.category || (r.course.toLowerCase().includes('lab') ? 'Sessional' : 'Theoretical'),
        }));
      return {
        day: DAYS[dayIdx].code,
        isToday: dayIdx === todayIndex,
        items,
      };
    });

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const todayRoutineItems = routines
      .filter((r) => r.day === todayIndex)
      .sort((a, b) => (a.minuteOfDay ?? a.hour * 60) - (b.minuteOfDay ?? b.hour * 60))
      .map((r) => {
        const startMin = r.minuteOfDay ?? r.hour * 60;
        const endMin = startMin + Math.max(1, r.span || 1) * 60;
        const status =
          nowMinutes >= endMin ? 'done' : nowMinutes >= startMin ? 'active' : 'upcoming';
        const progress =
          status === 'done'
            ? 100
            : status === 'active'
              ? Math.max(0, Math.min(100, Math.round(((nowMinutes - startMin) / (endMin - startMin)) * 100)))
              : 0;
        return {
          time: formatTimeMinutes(startMin, prefs.clock24),
          title: r.note ? `${r.course} · ${r.note}` : r.course,
          status,
          progress,
        };
      });
    const routineDoneCount = todayRoutineItems.filter((r) => r.status === 'done').length;
    const routineTotalCount = todayRoutineItems.length;
    const routinePct =
      routineTotalCount === 0 ? 0 : Math.round((routineDoneCount / routineTotalCount) * 100);

    const payload = {
      count: `${pendingCount} upcoming`,
      moreCount,
      today: `Today · ${formatShortDate(todayIso)}`,
      darkMode,
      items: shownItems.map((t) => ({
        id: t.id,
        title: t.title,
        done: t.done,
        time: `${formatShortDate(getTaskIso(t, satIso)).toUpperCase()} · ${t.hour === null ? 'All-day' : formatTaskTime(t, prefs.clock24)}`,
        tag: t.tag === 'Extra Class' ? 'Extra' : t.tag === 'Rescheduled' ? 'Resched' : t.tag,
      })),
      routineGrid,
      todayRoutine: {
        doneCount: routineDoneCount,
        totalCount: routineTotalCount,
        pct: routinePct,
        items: todayRoutineItems.slice(0, 5),
      },
    };
    try {
      bridge.syncTasks(JSON.stringify(payload));
    } catch {
      // ignore bridge errors
    }
  }, [visibleTasks, routines, todayIso, todayIndex, now, darkMode, prefs.clock24]);

  const toggleTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const nextDone = !target.done;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: nextDone } : t)));
    if (nextDone) {
      pushActivity({
        kind: 'done',
        title: target.title,
        subtitle: `Completed ${formatShortDate(getTaskIso(target))}${target.hour !== null ? ` · ${formatHour(target.hour, prefs.clock24)}` : ''}`,
        badge: 'Done',
      });
    }
  };

  const addTask = (input: { title: string; tag: TaskTag; day: number; date?: string; hour: number | null; minuteOfDay: number | null }) => {
    const resolvedDate =
      input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
        ? input.date
        : getTaskIso({ id: '', day: input.day, hour: null, duration: '', title: '', tag: 'Thesis', done: false });
    const resolvedDay = getDayIndexFromIso(resolvedDate);
    const duration =
      input.hour === null || input.minuteOfDay === null
        ? 'All-day'
        : `${formatTimeMinutes(input.minuteOfDay, true)}–${formatTimeMinutes(input.minuteOfDay + 60, true)}`;
    const newTask: Task = {
      id: makeId('t'),
      day: resolvedDay,
      date: resolvedDate,
      hour: input.hour,
      minuteOfDay: input.minuteOfDay ?? undefined,
      duration,
      title: input.title,
      tag: input.tag,
      done: false,
    };
    setTasks((prev) => [...prev, newTask]);
    setSelectedDay(resolvedDay);
    if (input.tag === 'Extra Class' || input.tag === 'Rescheduled') {
      pushActivity({
        kind: input.tag === 'Extra Class' ? 'extra' : 'rescheduled',
        title: input.title,
        subtitle: `${input.tag} on ${resolvedDate}${input.hour !== null ? ` · ${formatTimeMinutes(input.minuteOfDay ?? input.hour * 60, prefs.clock24)}` : ''}`,
        badge: input.tag === 'Extra Class' ? 'Extra' : 'Resched',
      });
    }
  };

  const updateTask = (
    id: string,
    input: { title: string; tag: TaskTag; day: number; date?: string; hour: number | null; minuteOfDay: number | null }
  ) => {
    const resolvedDate =
      input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
        ? input.date
        : getTaskIso({ id: '', day: input.day, hour: null, duration: '', title: '', tag: 'Thesis', done: false });
    const resolvedDay = getDayIndexFromIso(resolvedDate);
    const duration =
      input.hour === null || input.minuteOfDay === null
        ? 'All-day'
        : `${formatTimeMinutes(input.minuteOfDay, true)}–${formatTimeMinutes(input.minuteOfDay + 60, true)}`;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              title: input.title,
              tag: input.tag,
              day: resolvedDay,
              date: resolvedDate,
              hour: input.hour,
              minuteOfDay: input.minuteOfDay ?? undefined,
              duration,
            }
          : t
      )
    );
    setSelectedDay(resolvedDay);
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const clearCompleted = () => {
    let removed = 0;
    setTasks((prev) => {
      const kept = prev.filter((t) => !t.done);
      removed = prev.length - kept.length;
      return kept;
    });
    return removed;
  };

  const addRoutine = (input: {
    course: string;
    faculty: string;
    note: string;
    day: number;
    hour: number;
    minuteOfDay: number;
    span: number;
    category: RoutineCategory;
  }) => {
    setRoutines((prev) => [...prev, { id: makeId('r'), ...input }]);
    setSelectedDay(input.day);
    setActiveMode('routine');
    const d = DAYS[input.day];
    pushActivity({
      kind: 'routine',
      title: `${input.course} · ${input.faculty}`,
      subtitle: `Added to ${d.code} ${formatTimeMinutes(input.minuteOfDay, prefs.clock24)}`,
      badge: 'Routine',
    });
  };

  const updateRoutine = (
    id: string,
    input: {
      course: string;
      faculty: string;
      note: string;
      day: number;
      hour: number;
      minuteOfDay: number;
      span: number;
      category: RoutineCategory;
    }
  ) => {
    setRoutines((prev) => prev.map((r) => (r.id === id ? { id, ...input } : r)));
    setSelectedDay(input.day);
    setActiveMode('routine');
  };

  const deleteRoutine = (id: string) => {
    setRoutines((prev) => prev.filter((r) => r.id !== id));
  };

  const addCatalogCourse = (input: Omit<CourseCatalogEntry, 'id'>) => {
    setCourseCatalog((prev) => [...prev, { id: makeId('course'), ...input }]);
  };

  const updateCatalogCourse = (id: string, input: Omit<CourseCatalogEntry, 'id'>) => {
    setCourseCatalog((prev) => prev.map((course) => (course.id === id ? { id, ...input } : course)));
  };

  const deleteCatalogCourse = (id: string) => {
    setCourseCatalog((prev) => prev.filter((course) => course.id !== id));
  };

  const updatePrefs = (patch: Partial<Preferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    if (patch.defaultView) {
      setActiveMode(patch.defaultView);
    }
  };

  const toggleDarkMode = () => setDarkMode((d) => !d);

  const resetAll = () => {
    setTasks([]);
    setRoutines([]);
    setCourseCatalog([]);
    setPrefs(DEFAULT_PREFS);
    setActivity([]);
    setCtCourses([]);
    setActiveMode(DEFAULT_PREFS.defaultView);
    setSelectedDay(todayIndex);
    notifiedRef.current.clear();
    persistStorage(KEYS.notified, []);
  };

  const updateCtEntry = (courseId: string, ctIdx: number, entry: CtEntry) => {
    setCtCourses((prev) =>
      prev.map((c) => {
        if (c.id !== courseId) return c;
        const nextCts = c.cts.slice();
        nextCts[ctIdx] = entry;
        return { ...c, cts: nextCts };
      })
    );
  };

  const resetCtEntry = (courseId: string, ctIdx: number) => {
    updateCtEntry(courseId, ctIdx, { status: 'pending', score: null, note: '' });
  };

  const addCtEntry = (courseId: string) => {
    setCtCourses((prev) =>
      prev.map((course) =>
        course.id === courseId
          ? {
              ...course,
              cts: [...course.cts, { status: 'pending', score: null, note: '' }],
            }
          : course
      )
    );
  };

  const addCtCourse = (code: string, faculty?: string, name?: string) => {
    setCtCourses((prev) => [
      ...prev,
      {
        id: makeId('c'),
        code,
        name,
        faculty: faculty || 'Theory',
        cts: [
          { status: 'pending', score: null, note: '' },
          { status: 'pending', score: null, note: '' },
          { status: 'pending', score: null, note: '' },
          { status: 'pending', score: null, note: '' },
        ],
      },
    ]);
  };

  const enableNotifications = async (): Promise<PermissionState> => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      updatePrefs({ reminders: true });
      await enableExactAlarms();
    }
    return result;
  };

  const enableExactAlarms = async (): Promise<ExactAlarmPermissionState> => {
    const current = await checkExactAlarmPermission();
    if (current === 'granted' || current === 'unsupported') {
      setExactAlarmPermission(current);
      return current;
    }

    exactAlarmPromptRequestedRef.current = true;
    persistStorage(KEYS.exactAlarmPrompted, true);
    const result = await requestExactAlarmPermission();
    setExactAlarmPermission(result);
    return result;
  };

  const enableClassWakeNotifications = async (): Promise<PermissionState> => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') await enableExactAlarms();
    return result;
  };

  const requestClassAlarmFullScreenPermission = async (): Promise<boolean> => {
    const granted = await requestClassAlarmFullScreenPermissionUtil();
    setFullScreenAlarmPermission(granted);
    return granted;
  };

  const sendTestReminder = async (kind: 'pre' | 'post' = 'pre'): Promise<boolean> => {
    const nextTask =
      visibleTasks.find((t) => !t.done && getTaskIso(t, getSaturdayStartIso(now)) === todayIso && t.hour !== null) ??
      visibleTasks.find((t) => !t.done);
    const title = nextTask ? nextTask.title : 'Sample task reminder';
    const isPost = kind === 'post';
    const subtitle = isPost
      ? 'Task time ended · Complete or reschedule?'
      : `Starts in ${prefs.reminderLeadMinutes} min · Need to reschedule?`;

    showReminderToast({
      id: makeId('test'),
      taskId: nextTask?.id,
      kind,
      title,
      subtitle,
    });
    return sendPhoneNotification({
      title: isPost ? `Time's up · ${title}` : `Upcoming · ${title}`,
      body: subtitle,
      tag: `cadence-test-${kind}`,
      kind,
      taskId: nextTask?.id,
      url: nextTask ? `/#/reschedule/${encodeURIComponent(nextTask.id)}` : '/#/',
    });
  };

  const installApp = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!installPrompt) return 'unavailable';
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
    return outcome;
  };

  const value: DocketContextValue = {
    route,
    navigate,
    storageSaveError: failedStorageKeys.size > 0,
    nativeReminderSyncError,
    tasks,
    visibleTasks,
    routines,
    courseCatalog,
    addCatalogCourse,
    updateCatalogCourse,
    deleteCatalogCourse,
    prefs,
    darkMode,
    activity,
    activeMode,
    setActiveMode,
    selectedDay,
    setSelectedDay,
    toggleTask,
    addTask,
    updateTask,
    deleteTask,
    clearCompleted,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    updatePrefs,
    toggleDarkMode,
    resetAll,
    notificationPermission,
    exactAlarmPermission,
    fullScreenAlarmPermission,
    enableNotifications,
    enableClassWakeNotifications,
    enableExactAlarms,
    requestClassAlarmFullScreenPermission,
    sendTestReminder,
    activeReminder,
    dismissReminder: () => setActiveReminder(null),
    canInstall: Boolean(installPrompt),
    installApp,
    shouldOpenAddModal,
    clearOpenAddModal: () => setShouldOpenAddModal(false),
    rescheduleTaskId,
    requestReschedule: (taskId: string) => {
      setRoute('calendar');
      setRescheduleTaskId(taskId);
    },
    clearRescheduleTaskId: () => setRescheduleTaskId(null),
    ctCourses,
    updateCtEntry,
    resetCtEntry,
    addCtEntry,
    addCtCourse,
    now,
    todayIso,
    todayIndex,
    timeSyncSource,
    syncTimeNow,
  };

  return <DocketContext.Provider value={value}>{children}</DocketContext.Provider>;
};

export function useDocket(): DocketContextValue {
  const ctx = useContext(DocketContext);
  if (!ctx) throw new Error('useDocket must be used inside DocketProvider');
  return ctx;
}
