import React, { useEffect, useRef, useState } from 'react';
import { AppHeader, IconNavButton } from '../components/AppHeader';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { useDocket } from '../context/DocketContext';
import { CalendarMode, WeekStart } from '../types';
import { countUniqueCourses, formatClockTime, formatShortDate, getTaskDurationLabel, getTaskIso } from '../utils/date';

const WEEK_STARTS: { id: WeekStart; label: string }[] = [
  { id: 'saturday', label: 'Sat' },
  { id: 'sunday', label: 'Sun' },
  { id: 'monday', label: 'Mon' },
];

const VIEW_MODES: { id: CalendarMode; label: string }[] = [
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'hourly', label: 'Hourly' },
  { id: 'lists', label: 'Lists' },
  { id: 'routine', label: 'Routine' },
];

const LEAD_TIMES = [5, 10, 15, 30, 60];

export const SettingsPage: React.FC = () => {
  const {
    tasks,
    routines,
    prefs,
    darkMode,
    navigate,
    updatePrefs,
    toggleDarkMode,
    clearCompleted,
    resetAll,
    notificationPermission,
    exactAlarmPermission,
    enableNotifications,
    enableExactAlarms,
    sendTestReminder,
    canInstall,
    installApp,
    toggleTask,
    now,
    todayIso,
    timeSyncSource,
    syncTimeNow,
  } = useDocket();

  const todayTasks = tasks
    .filter((t) => getTaskIso(t) === todayIso)
    .sort((a, b) => (a.hour ?? 99) - (b.hour ?? 99));

  const handlePinWidget = () => {
    const bridge = (window as unknown as {
      CadenceWidgetBridge?: { pinWidget: () => boolean };
    }).CadenceWidgetBridge;
    if (bridge) {
      const ok = bridge.pinWidget();
      flashSaved(ok ? 'Widget pinned' : 'Use launcher');
      if (!ok) setShowInstallHelp(true);
    } else {
      setShowInstallHelp(true);
    }
  };

  const [savePill, setSavePill] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const timerRef = useRef<number | null>(null);

  const courseCount = countUniqueCourses(routines);

  const flashSaved = (label = 'Saved') => {
    setSavePill(label);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSavePill(null), 1400);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePrefChange = (patch: Partial<typeof prefs>, label = 'Saved') => {
    updatePrefs(patch);
    flashSaved(label);
  };

  return (
    <div className="min-h-screen w-full sm:max-w-[480px] sm:mx-auto bg-light-surface dark:bg-dark-surface graph-paper-bg flex flex-col relative pb-gutter-xl">
      <AppHeader
        left={
          <>
            <IconNavButton
              icon="home"
              label="Back to homepage"
              onClick={() => navigate('calendar')}
            />
            <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
              Settings
            </span>
          </>
        }
        right={
          savePill ? (
            <span className="px-gutter-sm py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary rounded-xs font-mono text-label-sm uppercase animate-pill-enter">
              {savePill}
            </span>
          ) : undefined
        }
      />

      <main className="flex-1 px-gutter-lg pt-gutter-lg flex flex-col gap-section">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            Settings &amp; Preferences
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Configure your academic week, routine defaults, and drafting-desk appearance.
          </p>
        </section>

        {/* Academic Term */}
        <section aria-labelledby="section-term-heading" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2
              id="section-term-heading"
              className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Academic Term
            </h2>
            <span className="px-gutter-sm py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary rounded-xs font-mono text-label-sm uppercase">
              Active
            </span>
          </div>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="w-10 h-10 shrink-0 rounded-sm bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary flex items-center justify-center text-light-on-primary-container dark:text-dark-on-primary-container">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  calendar_month
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {prefs.termLabel || 'Academic Term'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {courseCount} courses · {tasks.length} weekly tasks
                </span>
              </div>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Term label
              </span>
              <input
                type="text"
                value={prefs.termLabel}
                onChange={(e) => handlePrefChange({ termLabel: e.target.value })}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
            </label>
          </article>
        </section>

        {/* Schedule & Week */}
        <section aria-labelledby="section-schedule-heading" className="flex flex-col gap-gutter-sm">
          <h2
            id="section-schedule-heading"
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            Schedule &amp; Week
          </h2>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            <div className="p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Week starts on
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  First column in Week Widget and routine grid.
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Week start day"
                className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xs border border-light-outline-variant dark:border-dark-outline-variant rounded-sm"
              >
                {WEEK_STARTS.map((ws) => {
                  const active = prefs.weekStart === ws.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => handlePrefChange({ weekStart: ws.id })}
                      className={`px-gutter-sm py-gutter-xs rounded-xs font-mono text-label-sm uppercase text-center transition-colors duration-state-change ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {ws.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Default landing view
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tab opened when launching Cadence.
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Default landing view"
                className="grid grid-cols-4 gap-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xs border border-light-outline-variant dark:border-dark-outline-variant rounded-sm"
              >
                {VIEW_MODES.map((vm) => {
                  const active = prefs.defaultView === vm.id;
                  return (
                    <button
                      key={vm.id}
                      type="button"
                      onClick={() => handlePrefChange({ defaultView: vm.id })}
                      className={`px-gutter-xs py-gutter-xs rounded-xs font-body text-body-sm font-semibold text-center transition-colors duration-state-change ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {vm.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-gutter-lg flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Clock sync
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatClockTime(now, prefs.clock24)} · {formatShortDate(todayIso)} · {timeSyncSource === 'online' ? 'Synced online' : 'Mobile clock (offline)'}
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const src = await syncTimeNow();
                  flashSaved(src === 'online' ? 'Synced' : 'Local');
                }}
                className="shrink-0 px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-[11px] uppercase hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
              >
                Sync now
              </button>
            </div>

            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  24-hour clock
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Display blocks as 14:00 instead of 2:00 PM.
                </span>
              </div>
              <ToggleSwitch
                checked={prefs.clock24}
                label="Toggle 24-hour clock"
                onToggle={() => handlePrefChange({ clock24: !prefs.clock24 })}
              />
            </div>

            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Extra &amp; rescheduled classes
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Show makeup and moved sessions in the weekly calendar.
                </span>
              </div>
              <ToggleSwitch
                checked={prefs.trackExtra}
                label="Toggle extra and rescheduled class tracking"
                onToggle={() => handlePrefChange({ trackExtra: !prefs.trackExtra })}
              />
            </div>
          </div>
        </section>

        {/* Routine Grid */}
        <section aria-labelledby="section-routine-heading" className="flex flex-col gap-gutter-sm">
          <h2
            id="section-routine-heading"
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            Routine Grid
          </h2>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Category color-coding
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tint Theory, Sessional, Tutorial, and Assessment cells.
                </span>
              </div>
              <ToggleSwitch
                checked={prefs.routineColors}
                label="Toggle category color-coding"
                onToggle={() => handlePrefChange({ routineColors: !prefs.routineColors })}
              />
            </div>

            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Focus today&apos;s routine first
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Collapse full week until you tap Extend entire routine.
                </span>
              </div>
              <ToggleSwitch
                checked={prefs.routineTodayOnly}
                label="Toggle today-first routine view"
                onToggle={() => handlePrefChange({ routineTodayOnly: !prefs.routineTodayOnly })}
              />
            </div>

            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Fixed class slots
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Locked hourly timetable columns.
                </span>
              </div>
              <span className="px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xs font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {prefs.clock24 ? '08:00 – 16:00' : '8 AM – 4 PM'}
              </span>
            </div>
          </div>
        </section>

        {/* Appearance & Alerts */}
        <section aria-labelledby="section-appearance-heading" className="flex flex-col gap-gutter-sm">
          <h2
            id="section-appearance-heading"
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            Appearance &amp; Alerts
          </h2>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Dark drafting desk
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Switch between archival paper and warm charcoal.
                </span>
              </div>
              <ToggleSwitch
                checked={darkMode}
                label="Toggle dark drafting desk"
                onToggle={() => {
                  toggleDarkMode();
                  flashSaved('Saved');
                }}
              />
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Task reminders
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Notify {prefs.reminderLeadMinutes} minutes before scheduled tasks.
                  </span>
                </div>
                <ToggleSwitch
                  checked={prefs.reminders}
                  label="Toggle task reminders"
                  onToggle={() => {
                    const reminders = !prefs.reminders;
                    handlePrefChange({ reminders });
                    if (reminders && notificationPermission === 'granted') {
                      void enableExactAlarms();
                    }
                  }}
                />
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Turning reminders off cancels Cadence task alerts. Android notification permission may remain granted.
              </p>

              <div
                role="radiogroup"
                aria-label="Reminder lead time"
                className="grid grid-cols-5 gap-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xs border border-light-outline-variant dark:border-dark-outline-variant rounded-sm"
              >
                {LEAD_TIMES.map((mins) => {
                  const active = prefs.reminderLeadMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handlePrefChange({ reminderLeadMinutes: mins })}
                      className={`px-gutter-xs py-gutter-xs rounded-xs font-mono text-label-sm uppercase text-center transition-colors duration-state-change ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>

              {exactAlarmPermission && exactAlarmPermission !== 'unsupported' && (
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Reminder timing:{' '}
                    <strong className={exactAlarmPermission === 'granted' ? 'text-success' : 'text-light-on-surface dark:text-dark-on-surface'}>
                      {exactAlarmPermission === 'granted' ? 'Exact' : 'Needs access'}
                    </strong>
                  </span>
                  {exactAlarmPermission === 'denied' && notificationPermission === 'granted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const result = await enableExactAlarms();
                        flashSaved(result === 'granted' ? 'Exact reminders enabled' : 'Permission needed');
                      }}
                      className="px-gutter-sm py-gutter-xs bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm uppercase"
                    >
                      Allow
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  App reminders:{' '}
                  <strong
                    className={
                      !prefs.reminders
                        ? 'text-light-on-surface dark:text-dark-on-surface'
                        : notificationPermission === 'granted'
                        ? 'text-success'
                        : notificationPermission === 'denied'
                          ? 'text-error dark:text-red-400'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                    }
                  >
                    {!prefs.reminders
                      ? 'Off'
                      : notificationPermission === 'granted'
                      ? 'Enabled'
                      : notificationPermission === 'denied'
                        ? 'Blocked'
                        : notificationPermission === 'unsupported'
                          ? 'In-app only'
                          : 'Off'}
                  </strong>
                </span>
                <div className="flex items-center gap-gutter-xs">
                  {notificationPermission === 'default' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await enableNotifications();
                        flashSaved(res === 'granted' ? 'Enabled' : 'Blocked');
                      }}
                      className="px-gutter-sm py-gutter-xs bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm uppercase"
                    >
                      Enable
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!prefs.reminders}
                    onClick={async () => {
                      const sent = await sendTestReminder('pre');
                      flashSaved(sent ? 'Pre sent' : 'Phone alert failed');
                    }}
                    className="px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-xs font-mono text-[11px] uppercase hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Test pre
                  </button>
                  <button
                    type="button"
                    disabled={!prefs.reminders}
                    onClick={async () => {
                      const sent = await sendTestReminder('post');
                      flashSaved(sent ? 'Post sent' : 'Phone alert failed');
                    }}
                    className="px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-xs font-mono text-[11px] uppercase hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Test post
                  </button>
                </div>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Two phone alerts per timed task: <strong>before</strong> ({prefs.reminderLeadMinutes}m early) with <em>Reschedule</em>, and <strong>after</strong> task ends with <em>Complete</em> or <em>Reschedule</em>.
              </p>
            </div>
          </div>
        </section>

        {/* Home Screen & Widget */}
        <section aria-labelledby="section-widget-heading" className="flex flex-col gap-gutter-sm">
          <h2
            id="section-widget-heading"
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            Home Screen &amp; Widget
          </h2>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            <div className="p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Add to home screen
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Install Cadence with quick Add task &amp; Routine shortcuts.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (canInstall) {
                      const out = await installApp();
                      flashSaved(out === 'accepted' ? 'Installed' : 'Dismissed');
                    } else {
                      setShowInstallHelp((v) => !v);
                    }
                  }}
                  className="shrink-0 inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-sm hover:opacity-90"
                >
                  {canInstall ? 'Install' : 'How to'}
                </button>
              </div>
              {showInstallHelp && (
                <div className="p-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-1">
                  <span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">Android / Chrome:</strong> Menu (⋮) → Add to Home screen / Install app.
                  </span>
                  <span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">iPhone / Safari:</strong> Share (□↑) → Add to Home Screen.
                  </span>
                  <span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">Desktop Chrome / Edge:</strong> Click the install icon in the address bar.
                  </span>
                </div>
              )}
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Tasks widget preview
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Live preview adapted for {darkMode ? 'dark' : 'light'} mode.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePinWidget}
                  className="shrink-0 inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-sm hover:opacity-90 transition-opacity"
                >
                  Pin widget
                </button>
              </div>

              {/* Live Home-Screen Widget Preview Card (Matches Stitch Homescreen Widget) */}
              <div className="rounded-lg border border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-gutter-md flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="w-8 h-8 rounded-md border border-light-outline dark:border-dark-outline overflow-hidden shrink-0">
                      <img
                        src="/cadence_logo.jpg"
                        alt="Cadence icon"
                        className="w-full h-full object-cover block dark:hidden"
                      />
                      <img
                        src="/cadence_logo_dark.jpg"
                        alt="Cadence icon"
                        className="w-full h-full object-cover hidden dark:block"
                      />
                    </div>
                    <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {todayTasks.filter((t) => !t.done).length} upcoming
                    </span>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-full font-body text-body-sm font-semibold">
                    + Add task
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  {todayTasks.slice(0, 3).map((t) => {
                    const isExtra = t.tag === 'Extra Class';
                    const isResched = t.tag === 'Rescheduled';
                    const accentClass = isExtra
                      ? 'border-l-[3px] border-l-light-primary dark:border-l-dark-primary'
                      : isResched
                        ? 'border-l-[3px] border-l-warning'
                        : '';
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleTask(t.id)}
                        className={`w-full text-left flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant ${accentClass} rounded-sm`}
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <span
                            className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center ${
                              t.done
                                ? 'bg-light-primary dark:bg-dark-primary border-light-outline dark:border-dark-outline text-light-on-primary dark:text-dark-on-primary'
                                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline dark:border-dark-outline'
                            }`}
                            aria-hidden="true"
                          >
                            {t.done && (
                              <span className="material-symbols-outlined text-[10px]">check</span>
                            )}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span
                              className={`font-body text-body-sm truncate ${
                                t.done
                                  ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                  : 'text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              {t.title}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {getTaskDurationLabel(t, prefs.clock24)}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 px-gutter-xs py-0.5 rounded-xs border font-mono text-[10px] uppercase ${
                            isExtra
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-outline dark:border-dark-outline'
                              : isResched
                                ? 'bg-warning/15 dark:bg-warning/25 text-light-on-surface dark:text-dark-on-surface border-warning'
                                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          {isExtra ? 'Extra' : isResched ? 'Resched' : t.tag}
                        </span>
                      </button>
                    );
                  })}
                  {todayTasks.length === 0 && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-xs text-center">
                      No tasks scheduled for today.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Today · {formatShortDate(todayIso)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Data */}
        <section
          aria-labelledby="section-data-heading"
          className="flex flex-col gap-gutter-sm pb-gutter-lg"
        >
          <h2
            id="section-data-heading"
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            Workspace Data
          </h2>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Clear completed tasks
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Archive finished items from the current week.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const removed = clearCompleted();
                  flashSaved(removed > 0 ? `Cleared ${removed}` : 'None done');
                }}
                className="shrink-0 inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
              >
                Clear
              </button>
            </div>

            <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-error dark:text-red-400">
                    Reset routine &amp; schedule
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Clear saved tasks, routines, activity, and CT courses, then reset preferences.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="shrink-0 inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-error dark:text-red-400 border border-error dark:border-red-400 rounded-sm font-body text-body-sm hover:bg-error hover:text-on-error dark:hover:bg-error dark:hover:text-on-error transition-colors duration-state-change"
                >
                  Reset
                </button>
              </div>

              {confirmReset && (
                <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-error rounded-sm">
                  <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                    Reset all data &amp; prefs?
                  </span>
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-gutter-sm py-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm uppercase"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetAll();
                        setConfirmReset(false);
                        flashSaved('Reset');
                      }}
                      className="px-gutter-sm py-gutter-xs bg-error text-on-error border border-error rounded-xs font-mono text-label-sm uppercase"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
