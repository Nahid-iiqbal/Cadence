import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppHeader, IconNavButton } from '../components/AppHeader';
import { CadenceLogo } from '../components/CadenceLogo';
import { RoutineMatrix } from '../components/RoutineMatrix';
import { RoutineModal } from '../components/RoutineModal';
import { TaskModal } from '../components/TaskModal';
import { TaskRow } from '../components/TaskRow';
import { WeekWidget } from '../components/WeekWidget';
import { useDocket } from '../context/DocketContext';
import { HOURS, ROUTINE_CATEGORIES } from '../data/defaults';
import { CalendarMode, RoutineCategory, RoutineItem, Task } from '../types';
import {
  formatClockTime,
  formatHour,
  formatTimeMinutes,
  getDayIndexFromIso,
  getTaskIso,
  getTaskSortMinutes,
  getWeekDays,
  getWeekHeadingLabel,
  getWeekRangeLabel,
} from '../utils/date';

const MODES: { id: CalendarMode; label: string }[] = [
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'hourly', label: 'Hourly' },
  { id: 'lists', label: 'Lists' },
  { id: 'routine', label: 'Routine' },
];

export const CalendarPage: React.FC = () => {
  const {
    visibleTasks,
    routines,
    courseCatalog,
    prefs,
    activeMode,
    setActiveMode,
    selectedDay,
    setSelectedDay,
    navigate,
    toggleTask,
    addTask,
    updateTask,
    deleteTask,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    updatePrefs,
    shouldOpenAddModal,
    clearOpenAddModal,
    rescheduleTaskId,
    clearRescheduleTaskId,
    now,
    todayIso,
    todayIndex,
  } = useDocket();

  const [weekOffset, setWeekOffset] = useState(0);
  const weekDays = useMemo(
    () => getWeekDays(weekOffset, prefs.weekStart, todayIso),
    [weekOffset, prefs.weekStart, todayIso]
  );
  const orderedDayIndices = useMemo(() => weekDays.map((d) => d.index), [weekDays]);

  const selectedDayMeta =
    weekDays.find((d) => d.index === selectedDay) ?? weekDays[0];
  const selectedIso = selectedDayMeta.iso;

  const weekIsoSet = useMemo(() => new Set(weekDays.map((d) => d.iso)), [weekDays]);
  const weekTasks = useMemo(
    () => visibleTasks.filter((t) => weekIsoSet.has(getTaskIso(t))),
    [visibleTasks, weekIsoSet]
  );
  const remainingCount = weekTasks.filter((t) => !t.done).length;

  const dayTasks = weekTasks.filter((t) => getTaskIso(t) === selectedIso);
  const allDayTasks = dayTasks.filter((t) => t.hour === null);
  const timedTasks = dayTasks
    .filter((t) => t.hour !== null)
    .sort((a, b) => getTaskSortMinutes(a) - getTaskSortMinutes(b));
  const outsideHourTasks = timedTasks.filter((task) => !HOURS.includes(task.hour!));
  const dayRoutines = useMemo(
    () =>
      routines
        .filter((r) => r.day === selectedDayMeta.index)
        .sort((a, b) => (a.minuteOfDay ?? a.hour * 60) - (b.minuteOfDay ?? b.hour * 60)),
    [routines, selectedDayMeta.index]
  );
  const [showAllHours, setShowAllHours] = useState(false);
  const currentHour = now.getHours();
  const visibleHours = useMemo(() => {
    if (activeMode !== 'hourly' || !selectedDayMeta.isToday || showAllHours) {
      return HOURS;
    }
    return HOURS.filter((h) => h >= currentHour);
  }, [activeMode, selectedDayMeta.isToday, showAllHours, currentHour]);
  const visibleHourlyRoutines = useMemo(() => {
    if (activeMode !== 'hourly') return [];
    if (!selectedDayMeta.isToday || showAllHours) return dayRoutines;
    return dayRoutines.filter((r) => r.hour + (r.span || 1) > currentHour);
  }, [activeMode, selectedDayMeta.isToday, showAllHours, dayRoutines, currentHour]);
  const hourlyBlockCount =
    activeMode === 'hourly'
      ? visibleHours.reduce((sum, h) => sum + timedTasks.filter((t) => t.hour === h).length, 0) +
        visibleHourlyRoutines.length
      : timedTasks.length;

  // Task Modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalHour, setTaskModalHour] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Routine Modal state
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [routineModalDay, setRoutineModalDay] = useState(todayIndex);
  const [routineModalHour, setRoutineModalHour] = useState(8);
  const [editingRoutine, setEditingRoutine] = useState<RoutineItem | null>(null);

  useEffect(() => {
    if (shouldOpenAddModal) {
      setEditingTask(null);
      setTaskModalHour(null);
      setTaskModalOpen(true);
      clearOpenAddModal();
    }
  }, [shouldOpenAddModal, clearOpenAddModal]);

  useEffect(() => {
    if (!rescheduleTaskId) return;
    const target = visibleTasks.find((t) => t.id === rescheduleTaskId);
    if (target) {
      setEditingTask(target);
      setTaskModalHour(target.hour);
      setTaskModalOpen(true);
    }
    clearRescheduleTaskId();
  }, [rescheduleTaskId, visibleTasks, clearRescheduleTaskId]);

  const openAddTask = (hour: number | null) => {
    setEditingTask(null);
    setTaskModalHour(hour);
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskModalHour(task.hour);
    setTaskModalOpen(true);
  };

  const openAddRoutine = (dayIdx: number, hour: number) => {
    setEditingRoutine(null);
    setRoutineModalDay(dayIdx);
    setRoutineModalHour(hour);
    setRoutineModalOpen(true);
  };

  const openEditRoutine = (item: RoutineItem) => {
    setEditingRoutine(item);
    setRoutineModalDay(item.day);
    setRoutineModalHour(item.hour);
    setRoutineModalOpen(true);
  };

  const handleWidgetSelectDay = (dayIso: string, dayIndex: number) => {
    setSelectedDay(dayIndex);
    if (activeMode === 'lists') {
      const target = document.getElementById(`day-list-card-${dayIso}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const jumpToToday = () => {
    setWeekOffset(0);
    setSelectedDay(getDayIndexFromIso(todayIso));
  };

  return (
    <div className="min-h-screen w-full sm:max-w-[480px] sm:mx-auto bg-light-surface dark:bg-dark-surface graph-paper-bg flex flex-col relative pb-24">
      <AppHeader
        left={
          <>
            <span className="inline-flex h-8 items-center gap-1.5 px-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm font-bold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
              <CadenceLogo className="w-7 h-7 shrink-0" />
              <span>Cadence</span>
            </span>
            <span className="hidden sm:inline-block px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xs font-mono text-[11px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {getWeekRangeLabel(weekDays)}
            </span>
          </>
        }
        right={
          <div className="flex max-w-[55vw] items-center gap-gutter-xs overflow-x-auto">
            <IconNavButton
              icon="calendar_month"
              label="Calendar Preview"
              onClick={() => navigate('calendar-preview')}
            />
            <IconNavButton
              icon="checklist"
              label="All Tasks"
              onClick={() => navigate('tasks')}
            />
            <IconNavButton
              icon="fact_check"
              label="CT Tracker"
              onClick={() => navigate('ct-tracker')}
            />
            <IconNavButton
              icon="bar_chart"
              label="Analytics and Activity Summary"
              onClick={() => navigate('analytics')}
            />
            <IconNavButton
              icon="settings"
              label="Settings and Preferences"
              onClick={() => navigate('settings')}
            />
          </div>
        }
      />

      <main className="flex-1 px-gutter-lg pt-gutter-lg flex flex-col gap-gutter-lg">
        {/* Editorial Week Heading + Week Switcher */}
        <section className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="w-7 h-7 shrink-0 inline-flex items-center justify-center bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface truncate">
              {getWeekHeadingLabel(weekDays)}
            </h1>
            <button
              type="button"
              aria-label="Next week"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="w-7 h-7 shrink-0 inline-flex items-center justify-center bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>
          <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
            {remainingCount} left
          </span>
        </section>

        <WeekWidget
          orderedDays={weekDays}
          tasks={visibleTasks}
          selectedIso={selectedIso}
          activeMode={activeMode}
          onSelectDay={handleWidgetSelectDay}
        />

        <section aria-label="Week layout mode" className="flex flex-col gap-gutter-md">
          <div
            role="tablist"
            aria-label="Week layout mode"
            className="grid grid-cols-4 p-gutter-xs bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-full gap-gutter-xs"
          >
            {MODES.map((m) => {
              const isActive = m.id === activeMode;
              return (
                <button
                  key={m.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveMode(m.id)}
                  className={`px-gutter-sm py-gutter-xs rounded-full font-body text-body-sm transition-all duration-state-change ease-state-change active:scale-[0.97] text-center ${
                    isActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {activeMode !== 'lists' && activeMode !== 'routine' && (
            <div className="grid grid-cols-7 gap-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-xs">
              {weekDays.map((d) => {
                const isSelected = d.iso === selectedIso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setSelectedDay(d.index)}
                    className={`flex flex-col items-center py-gutter-xs rounded-sm border transition-colors duration-state-change ease-state-change ${
                      isSelected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-outline dark:border-dark-outline'
                        : 'bg-transparent text-light-on-surface dark:text-dark-on-surface border-transparent hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                    }`}
                  >
                    <span
                      className={`font-mono text-label-sm uppercase ${
                        isSelected
                          ? 'text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {d.short}
                    </span>
                    <span className="font-mono text-body-sm font-bold tabular-nums">{d.date}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeMode === 'routine' && (
            <div key="routine" className="animate-view-enter">
              <RoutineMatrix
                routines={routines}
                orderedDayIndices={orderedDayIndices}
                todayIndex={todayIndex}
                colorCodeByCategory={prefs.routineColors}
                todayOnlyDefault={prefs.routineTodayOnly}
                clock24={prefs.clock24}
                slotStartHour={prefs.routineStartHour}
                slotEndHour={prefs.routineEndHour}
                onToggleColorCode={() => updatePrefs({ routineColors: !prefs.routineColors })}
                onAddAt={openAddRoutine}
                onEditItem={openEditRoutine}
              />
            </div>
          )}

          {activeMode === 'lists' && (
            <div key={`lists-${weekOffset}`} className="flex flex-col gap-gutter-md animate-view-enter">
              {weekDays.map((d) => {
                const listTasks = weekTasks.filter((t) => getTaskIso(t) === d.iso);
                return (
                  <section
                    key={d.iso}
                    id={`day-list-card-${d.iso}`}
                    className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm overflow-hidden"
                  >
                    <header
                      className={`px-gutter-md py-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between ${
                        d.isToday
                          ? 'bg-light-primary-container dark:bg-dark-primary-container'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className={`font-mono text-label-sm font-bold uppercase ${
                            d.isToday
                              ? 'text-light-on-primary-container dark:text-dark-on-primary-container'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {d.code} {d.date}
                        </span>
                        {d.isToday && (
                          <span className="px-gutter-xs py-0.5 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary rounded-xs font-mono text-label-sm uppercase">
                            Today
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {listTasks.length} tasks
                      </span>
                    </header>
                    <div className="p-gutter-sm flex flex-col gap-gutter-xs">
                      {listTasks.length === 0 ? (
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm px-gutter-xs">
                          No tasks scheduled.
                        </p>
                      ) : (
                        listTasks.map((t) => (
                          <TaskRow
                            key={t.id}
                            task={t}
                            clock24={prefs.clock24}
                            onToggle={toggleTask}
                            onEdit={openEditTask}
                          />
                        ))
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {(activeMode === 'hybrid' || activeMode === 'hourly') && (
            <div
              key={`${activeMode}-${selectedIso}`}
              className="flex flex-col gap-gutter-md animate-view-enter"
            >
              {activeMode === 'hybrid' && (
                <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-xs">
                    <span className="font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface">
                      All-day · {selectedDayMeta.code} {selectedDayMeta.date}
                    </span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {allDayTasks.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    {allDayTasks.length === 0 ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        No scheduled tasks for this day.
                      </p>
                    ) : (
                      allDayTasks.map((t) => (
                        <TaskRow
                          key={t.id}
                          task={t}
                          clock24={prefs.clock24}
                          onToggle={toggleTask}
                          onEdit={openEditTask}
                        />
                      ))
                    )}
                  </div>
                </section>
              )}

              <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm overflow-hidden">
                <header className="px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-xs">
                  <span className="font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface truncate">
                    Time blocks · {selectedDayMeta.code} {selectedDayMeta.date}
                    {activeMode === 'hourly' && selectedDayMeta.isToday && !showAllHours
                      ? ` · From ${formatHour(currentHour, prefs.clock24)}`
                      : ''}
                  </span>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    {activeMode === 'hourly' && selectedDayMeta.isToday && (
                      <button
                        type="button"
                        onClick={() => setShowAllHours((v) => !v)}
                        className="px-gutter-xs py-0.5 rounded-xs border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[10px] uppercase text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                      >
                        {showAllHours ? 'From now' : 'Full day'}
                      </button>
                    )}
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {hourlyBlockCount} blocks
                    </span>
                  </div>
                </header>

                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {activeMode === 'hourly' && selectedDayMeta.isToday && !showAllHours && visibleHours.length === 0 ? (
                    <div className="p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        No remaining class hours for today (after {formatHour(HOURS[HOURS.length - 1], prefs.clock24)}).
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAllHours(true)}
                        className="px-gutter-md py-gutter-xs rounded-sm border border-light-outline dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-label-sm uppercase text-light-primary dark:text-dark-primary"
                      >
                        Show earlier hours
                      </button>
                    </div>
                  ) : visibleHours.map((h) => {
                    const slotTasks = timedTasks.filter((t) => t.hour === h);
                    const slotRoutines =
                      activeMode === 'hourly'
                        ? visibleHourlyRoutines.filter((r) => {
                            const end = r.hour + (r.span || 1);
                            if (selectedDayMeta.isToday && !showAllHours && h === currentHour) {
                              return r.hour <= currentHour && end > currentHour;
                            }
                            return r.hour === h;
                          })
                        : [];
                    const hasItems = slotTasks.length > 0 || slotRoutines.length > 0;
                    return (
                      <div key={h} className="grid grid-cols-[62px_1fr] min-h-[52px]">
                        <div className="px-gutter-xs py-gutter-sm border-r border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums flex items-start justify-end">
                          {prefs.clock24 ? formatHour(h, true) : `${h % 12 || 12}${h >= 12 ? 'p' : 'a'}`}
                        </div>
                        <div className="p-gutter-xs flex flex-col gap-gutter-xs relative">
                          {selectedDayMeta.isToday && h === currentHour && (
                            <div className="flex items-center gap-gutter-xs mb-gutter-xs">
                              <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary shrink-0" />
                              <div className="h-px flex-1 bg-light-primary dark:bg-dark-primary" />
                              <span className="font-mono text-[10px] text-light-primary dark:text-dark-primary uppercase tabular-nums">
                                Now · {formatClockTime(now, prefs.clock24)}
                              </span>
                            </div>
                          )}

                          {slotRoutines.map((item) => {
                            const catKey: RoutineCategory =
                              item.category ||
                              (item.course.toLowerCase().includes('lab')
                                ? 'Sessional'
                                : 'Theoretical');
                            const catStyle = ROUTINE_CATEGORIES[catKey];
                            const colorClasses = prefs.routineColors
                              ? catStyle.block
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant';
                            const endHour = item.hour + (item.span || 1);
                            const isOngoing =
                              selectedDayMeta.isToday && currentHour >= item.hour && currentHour < endHour;
                            const subParts = [
                              `${formatTimeMinutes(item.minuteOfDay ?? item.hour * 60, prefs.clock24)}–${formatTimeMinutes((item.minuteOfDay ?? item.hour * 60) + (item.span || 1) * 60, prefs.clock24)}`,
                              item.note,
                              item.faculty,
                            ].filter(Boolean);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => openEditRoutine(item)}
                                className={`w-full text-left px-gutter-sm py-gutter-xs rounded-xs border flex items-center justify-between gap-gutter-sm ${colorClasses} hover:opacity-90 transition-opacity`}
                              >
                                <div className="flex flex-col min-w-0">
                                  <span className="font-body text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                                    {item.course}
                                  </span>
                                  <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate tabular-nums">
                                    {subParts.join(' · ')}
                                  </span>
                                </div>
                                <span className={`shrink-0 px-gutter-xs py-0.5 rounded-xs border font-mono text-[10px] uppercase ${
                                  isOngoing
                                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-outline dark:border-dark-outline'
                                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                                }`}>
                                  {isOngoing ? 'Now' : catStyle.label}
                                </span>
                              </button>
                            );
                          })}

                          {slotTasks.map((t) => (
                            <TaskRow
                              key={t.id}
                              task={t}
                              clock24={prefs.clock24}
                              onToggle={toggleTask}
                              onEdit={openEditTask}
                            />
                          ))}

                          {!hasItems && (
                            <button
                              type="button"
                              onClick={() => openAddTask(h)}
                              aria-label={`Add task at ${formatHour(h, prefs.clock24)}`}
                              className="w-full h-full min-h-[36px] text-left px-gutter-sm rounded-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change group flex items-center"
                            >
                              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-0 group-hover:opacity-100">
                                + Add at {formatHour(h, prefs.clock24)}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              {outsideHourTasks.length > 0 && (
                <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md flex flex-col gap-gutter-sm">
                  <h2 className="font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface">
                    Other times
                  </h2>
                  {outsideHourTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      clock24={prefs.clock24}
                      onToggle={toggleTask}
                      onEdit={openEditTask}
                    />
                  ))}
                </section>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Floating Bottom Action Bar */}
      <button
        type="button"
        onClick={jumpToToday}
        className="fixed bottom-5 right-4 z-30 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-full font-mono text-label-sm uppercase hover:bg-light-surface-container dark:hover:bg-dark-surface-container active:scale-95 transition-all duration-state-change ease-state-change"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          today
        </span>
        <span>Today</span>
      </button>

      {!taskModalOpen &&
        !routineModalOpen &&
        createPortal(
          <button
            type="button"
            aria-label="Add task"
            onClick={() => openAddTask(null)}
            style={{
              bottom: 'calc(var(--safe-bottom) + 1.25rem)',
              left: 'calc(var(--safe-left) + 1rem)',
            }}
            className="fixed z-[60] w-14 h-14 inline-flex items-center justify-center bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-full shadow-lg hover:opacity-95 active:scale-95 transition-all duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              add
            </span>
          </button>,
          document.body
        )}

      <TaskModal
        open={taskModalOpen}
        initialDay={selectedDay}
        initialDate={selectedIso}
        initialHour={taskModalHour}
        editingTask={editingTask}
        clock24={prefs.clock24}
        onClose={() => setTaskModalOpen(false)}
        onSave={(input) => {
          if (editingTask) {
            updateTask(editingTask.id, input);
          } else {
            addTask(input);
          }
        }}
        onDelete={deleteTask}
      />

      <RoutineModal
        open={routineModalOpen}
        initialDay={routineModalDay}
        initialHour={routineModalHour}
        editingItem={editingRoutine}
        courses={courseCatalog}
        onClose={() => setRoutineModalOpen(false)}
        onSave={(input) => {
          if (editingRoutine) {
            updateRoutine(editingRoutine.id, input);
          } else {
            addRoutine(input);
          }
        }}
        onDelete={deleteRoutine}
      />
    </div>
  );
};
