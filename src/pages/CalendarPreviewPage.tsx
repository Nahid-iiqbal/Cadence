import React, { useMemo, useState } from 'react';
import { AppHeader, IconNavButton } from '../components/AppHeader';
import { TaskModal } from '../components/TaskModal';
import { useDocket } from '../context/DocketContext';
import { Task } from '../types';
import {
  getDayIndexFromIso,
  getTaskDurationLabel,
  getTaskIso,
  getTaskSortMinutes,
} from '../utils/date';

function pad2(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

function toDateKey(y: number, mZero: number, d: number) {
  return `${y}-${pad2(mZero + 1)}-${pad2(d)}`;
}

function getCompactChipStyle(task: Task) {
  if (task.done) {
    return 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-success border-success/40 line-through';
  }
  if (task.tag === 'Extra Class') {
    return 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-light-primary dark:border-dark-primary';
  }
  if (task.tag === 'Rescheduled') {
    return 'bg-warning/15 dark:bg-warning/25 text-light-on-surface dark:text-dark-on-surface border-warning';
  }
  return 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant';
}

function getShortTag(task: Task) {
  if (task.tag === 'Extra Class') return 'Extra';
  if (task.tag === 'Rescheduled') return 'Resch';
  if (task.tag === 'Lab Report') return 'Lab';
  if (task.tag === 'Coursework') return 'Work';
  if (task.tag === 'Research') return 'Rsch';
  return task.tag || 'Task';
}

const WEEKDAY_HEADERS = ['S', 'S', 'M', 'T', 'W', 'T', 'F'];

export const CalendarPreviewPage: React.FC = () => {
  const { visibleTasks, prefs, toggleTask, addTask, updateTask, deleteTask, navigate, now, todayIso } =
    useDocket();

  const [viewYear, setViewYear] = useState(() => now.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayIso);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const monthDate = useMemo(() => new Date(viewYear, viewMonth, 1), [viewYear, viewMonth]);
  const monthLabel = monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  // Saturday-start offset: JS getDay() 0=Sun..6=Sat -> Sat=0, Sun=1..Fri=6
  const firstDayOffset = (monthDate.getDay() + 1) % 7;
  const totalCells = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;

  const monthPrefix = `${viewYear}-${pad2(viewMonth + 1)}-`;
  const monthTaskCount = useMemo(
    () => visibleTasks.filter((t) => getTaskIso(t).startsWith(monthPrefix)).length,
    [visibleTasks, monthPrefix]
  );

  const selectedDayTasks = useMemo(
    () =>
      visibleTasks
        .filter((t) => getTaskIso(t) === selectedDateKey)
        .sort((a, b) => getTaskSortMinutes(a) - getTaskSortMinutes(b)),
    [visibleTasks, selectedDateKey]
  );

  const selectedDateLabel = useMemo(() => {
    const dt = new Date(`${selectedDateKey}T00:00:00`);
    const base = Number.isNaN(dt.getTime())
      ? selectedDateKey
      : dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return selectedDateKey === todayIso ? `${base} · Today` : base;
  }, [selectedDateKey, todayIso]);

  const doneCount = selectedDayTasks.filter((t) => t.done).length;

  const goPrevMonth = () => {
    const ny = viewMonth === 0 ? viewYear - 1 : viewYear;
    const nm = viewMonth === 0 ? 11 : viewMonth - 1;
    setViewYear(ny);
    setViewMonth(nm);
    setSelectedDateKey(toDateKey(ny, nm, 1));
  };

  const goNextMonth = () => {
    const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nm = viewMonth === 11 ? 0 : viewMonth + 1;
    setViewYear(ny);
    setViewMonth(nm);
    setSelectedDateKey(toDateKey(ny, nm, 1));
  };

  return (
    <div className="min-h-screen w-full sm:max-w-[480px] sm:mx-auto bg-light-surface dark:bg-dark-surface graph-paper-bg flex flex-col relative pb-24">
      <AppHeader
        left={
          <>
            <IconNavButton
              icon="home"
              label="Back to homepage"
              onClick={() => navigate('calendar')}
            />
            <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
              Calendar Preview
            </span>
          </>
        }
      />

      <main className="flex-1 px-gutter-lg pt-gutter-lg flex flex-col gap-gutter-lg">
        {/* Title & Month Switcher */}
        <section className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
              Calendar Preview
            </h1>
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {monthTaskCount} tasks
            </span>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm px-gutter-md py-gutter-sm">
            <button
              type="button"
              aria-label="Previous month"
              onClick={goPrevMonth}
              className="inline-flex items-center justify-center w-7 h-7 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-xs hover:border-light-outline dark:hover:border-dark-outline transition-colors"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {monthLabel}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={goNextMonth}
              className="inline-flex items-center justify-center w-7 h-7 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-xs hover:border-light-outline dark:hover:border-dark-outline transition-colors"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          {/* Compact Legend */}
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs px-gutter-xs">
            <span className="inline-flex items-center gap-1.5 font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="w-2 h-2 rounded-xs bg-light-on-surface dark:bg-dark-on-surface inline-block" aria-hidden="true" />
              Task
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="w-2 h-2 rounded-xs bg-light-primary dark:bg-dark-primary inline-block" aria-hidden="true" />
              Extra
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="w-2 h-2 rounded-xs bg-warning inline-block" aria-hidden="true" />
              Resched
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="w-2 h-2 rounded-xs bg-success inline-block" aria-hidden="true" />
              Done
            </span>
          </div>
        </section>

        {/* Full Month Compact Calendar Grid */}
        <section
          aria-label="Full month task calendar"
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm overflow-hidden animate-view-enter"
          key={`${viewYear}-${viewMonth}`}
        >
          <div className="grid grid-cols-7 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline dark:border-dark-outline">
            {WEEKDAY_HEADERS.map((label, idx) => (
              <div
                key={idx}
                className={`py-1.5 text-center font-mono text-label-sm font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant ${
                  idx < 6 ? 'border-r border-light-outline-variant dark:border-dark-outline-variant' : ''
                }`}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {Array.from({ length: totalCells }, (_, i) => {
              const dayNum = i - firstDayOffset + 1;
              const isValidDay = dayNum >= 1 && dayNum <= daysInMonth;
              const colIdx = i % 7;
              const isLastRow = i >= totalCells - 7;
              const borderClasses = `${colIdx < 6 ? 'border-r' : ''} ${
                !isLastRow ? 'border-b' : ''
              } border-light-outline-variant dark:border-dark-outline-variant`;

              if (!isValidDay) {
                return (
                  <div
                    key={i}
                    className={`min-h-[68px] bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40 ${borderClasses}`}
                  />
                );
              }

              const dateKey = toDateKey(viewYear, viewMonth, dayNum);
              const dayTasks = visibleTasks.filter((t) => getTaskIso(t) === dateKey);
              const isToday = dateKey === todayIso;
              const isSelected = dateKey === selectedDateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(dateKey)}
                  aria-label={`${monthLabel} ${dayNum}: ${dayTasks.length} tasks`}
                  aria-pressed={isSelected}
                  className={`min-h-[68px] p-1 flex flex-col items-stretch justify-start gap-0.5 text-left transition-colors duration-state-change ${borderClasses} ${
                    isSelected
                      ? 'bg-light-primary-container/60 dark:bg-dark-primary-container/70 ring-1 ring-inset ring-light-primary dark:ring-dark-primary'
                      : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`font-mono text-label-sm tabular-nums leading-none px-1 py-0.5 rounded-xs ${
                        isToday
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold'
                          : isSelected
                            ? 'text-light-on-surface dark:text-dark-on-surface font-bold'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {dayNum}
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 w-full mt-0.5">
                    {dayTasks.slice(0, 2).map((t) => (
                      <span
                        key={t.id}
                        className={`block w-full px-1 py-px border rounded-xs font-mono text-[10px] leading-tight truncate ${getCompactChipStyle(t)}`}
                      >
                        {getShortTag(t)}
                      </span>
                    ))}
                    {dayTasks.length > 2 && (
                      <span className="font-mono text-[10px] leading-none text-light-primary dark:text-dark-primary font-bold px-0.5">
                        +{dayTasks.length - 2}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Cell Details Panel */}
        <section aria-label="Selected day task details" className="flex flex-col pb-gutter-lg">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-b-0 border-light-outline dark:border-dark-outline rounded-t-sm">
              <span
                className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary inline-block"
                aria-hidden="true"
              />
              <span className="font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface">
                {selectedDateLabel}
              </span>
            </div>
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums pr-gutter-xs">
              {selectedDayTasks.length > 0
                ? `${selectedDayTasks.length} tasks · ${doneCount} done`
                : '0 tasks'}
            </span>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-tr-sm rounded-b-sm p-gutter-md flex flex-col gap-gutter-xs">
            {selectedDayTasks.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                No tasks scheduled for this date.
              </p>
            ) : (
              selectedDayTasks.map((task) => {
                const isExtra = task.tag === 'Extra Class';
                const isResched = task.tag === 'Rescheduled';
                const accentClass = isExtra
                  ? 'border-l-[3px] border-l-light-primary dark:border-l-dark-primary'
                  : isResched
                    ? 'border-l-[3px] border-l-warning'
                    : '';

                return (
                  <div
                    key={task.id}
                    className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm border ${accentClass} rounded-sm transition-colors duration-state-change ${
                      task.done
                        ? 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low'
                        : 'border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex items-center gap-gutter-sm min-w-0 flex-1 text-left"
                    >
                      <span
                        className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center ${
                          task.done
                            ? 'bg-light-primary dark:bg-dark-primary border-light-outline dark:border-dark-outline text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline dark:border-dark-outline'
                        }`}
                        aria-hidden="true"
                      >
                        {task.done && (
                          <span className="material-symbols-outlined text-body-sm animate-check-pop">
                            check
                          </span>
                        )}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span
                          className={`font-body text-body-md truncate ${
                            task.done
                              ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              : 'text-light-on-surface dark:text-dark-on-surface font-semibold'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {getTaskDurationLabel(task, prefs.clock24)} · {task.tag}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Edit ${task.title}`}
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                      className="w-7 h-7 shrink-0 inline-flex items-center justify-center rounded-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        more_vert
                      </span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* Circular Floating + FAB */}
      <button
        type="button"
        aria-label="Add task"
        onClick={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
        className="fixed bottom-5 left-4 z-30 w-14 h-14 inline-flex items-center justify-center bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-full hover:opacity-95 active:scale-95 transition-all duration-state-change ease-state-change"
      >
        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
          add
        </span>
      </button>

      <TaskModal
        open={modalOpen}
        initialDay={getDayIndexFromIso(selectedDateKey)}
        initialDate={selectedDateKey}
        initialHour={null}
        editingTask={editingTask}
        clock24={prefs.clock24}
        onClose={() => setModalOpen(false)}
        onSave={(input) => {
          if (editingTask) updateTask(editingTask.id, input);
          else addTask(input);
        }}
        onDelete={deleteTask}
      />
    </div>
  );
};
