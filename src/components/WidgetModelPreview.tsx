import React, { useMemo, useRef, useState } from 'react';
import { DAYS, ROUTINE_SLOTS } from '../data/defaults';
import { RoutineCategory, RoutineItem, Task } from '../types';
import {
  formatShortDate,
  formatTaskTime,
  formatTimeMinutes,
  getTaskIso,
  getTaskSortMinutes,
} from '../utils/date';

interface WidgetModelPreviewProps {
  tasks: Task[];
  routines: RoutineItem[];
  todayIso: string;
  todayIndex: number;
  now: Date;
  clock24: boolean;
  onToggleTask: (id: string) => void;
  onAddTask: () => void;
  onOpenApp: () => void;
}

const SLIDE_LABELS = ['1/3 · Tasks', '2/3 · Routine', '3/3 · Compact Routine'];

function getShortCourseCode(course: string): string {
  const head = course.split('·')[0].trim();
  if (head.length <= 8) return head;
  return head.slice(0, 8);
}

function getDayShortLabel(iso: string, todayIso: string): string {
  if (iso === todayIso) return formatShortDate(iso).toUpperCase();
  return formatShortDate(iso).toUpperCase();
}

export const WidgetModelPreview: React.FC<WidgetModelPreviewProps> = ({
  tasks,
  routines,
  todayIso,
  todayIndex,
  now,
  clock24,
  onToggleTask,
  onAddTask,
  onOpenApp,
}) => {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.done)
        .sort((a, b) => {
          const da = getTaskIso(a);
          const db = getTaskIso(b);
          if (da !== db) return da.localeCompare(db);
          return getTaskSortMinutes(a) - getTaskSortMinutes(b);
        }),
    [tasks]
  );

  const shownTasks = upcomingTasks.slice(0, 3);
  const moreCount = Math.max(0, upcomingTasks.length - shownTasks.length);

  const gridDayIndices = useMemo(() => {
    const base = [0, 1, 2, 3, 4];
    const extras = [5, 6].filter((idx) => routines.some((r) => r.day === idx));
    return [...base, ...extras];
  }, [routines]);

  const todayRoutines = useMemo(
    () =>
      routines
        .filter((r) => r.day === todayIndex)
        .sort((a, b) => (a.minuteOfDay ?? a.hour * 60) - (b.minuteOfDay ?? b.hour * 60)),
    [routines, todayIndex]
  );

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const progression = useMemo(() => {
    return todayRoutines.map((r) => {
      const startMin = r.hour * 60;
      const endMin = (r.hour + Math.max(1, r.span || 1)) * 60;
      const status: 'done' | 'active' | 'upcoming' =
        nowMinutes >= endMin ? 'done' : nowMinutes >= startMin ? 'active' : 'upcoming';
      const progress =
        status === 'done'
          ? 100
          : status === 'active'
            ? Math.max(0, Math.min(100, Math.round(((nowMinutes - startMin) / (endMin - startMin)) * 100)))
            : 0;
      return { item: r, status, progress };
    });
  }, [todayRoutines, nowMinutes]);

  const doneCount = progression.filter((p) => p.status === 'done').length;
  const totalCount = progression.length;
  const donePct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  const scrollToSlide = (idx: number) => {
    const el = carouselRef.current;
    if (el) {
      el.scrollTo({ left: el.clientWidth * idx, behavior: 'smooth' });
    }
    setActiveSlide(idx);
  };

  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.max(0, Math.min(2, Math.round(el.scrollLeft / el.clientWidth)));
    if (idx !== activeSlide) setActiveSlide(idx);
  };

  return (
    <div className="w-full rounded-lg border border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-gutter-md flex flex-col gap-gutter-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
        <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {SLIDE_LABELS[activeSlide]}
        </span>
        <button
          type="button"
          onClick={onAddTask}
          className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-full font-body text-body-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            add
          </span>
          <span>Add task</span>
        </button>
      </div>

      {/* Swipable 3-Window Viewport */}
      <div
        ref={carouselRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth touch-pan-x h-[218px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Window 1: Tasks */}
        <div className="w-full shrink-0 snap-start flex flex-col justify-between gap-gutter-xs">
          <div className="flex flex-col gap-gutter-xs">
            {shownTasks.length === 0 ? (
              <div className="py-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No upcoming tasks. Tap + Add task.
              </div>
            ) : (
              shownTasks.map((t) => {
                const isExtra = t.tag === 'Extra Class';
                const isResched = t.tag === 'Rescheduled';
                const borderAccent = isExtra
                  ? 'border-l-[3px] border-l-light-primary dark:border-l-dark-primary'
                  : isResched
                    ? 'border-l-[3px] border-l-warning'
                    : '';
                const badgeClass = isExtra
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-light-primary dark:border-dark-primary'
                  : isResched
                    ? 'bg-warning/15 dark:bg-warning/25 text-light-on-surface dark:text-dark-on-surface border-warning'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant';
                const iso = getTaskIso(t);
                const timeStr = t.hour === null ? 'All-day' : formatTaskTime(t, clock24);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onToggleTask(t.id)}
                    className={`w-full text-left flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline text-light-on-surface dark:text-dark-on-surface rounded-sm transition-colors ${borderAccent}`}
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span className="w-4 h-4 shrink-0 rounded-full border border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex items-center justify-center" aria-hidden="true" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-body text-body-sm leading-snug truncate">{t.title}</span>
                        <span className="font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {getDayShortLabel(iso, todayIso)} · {timeStr}
                        </span>
                      </div>
                    </div>
                    <span className={`shrink-0 px-gutter-xs py-0.5 rounded-xs border font-mono text-[10px] uppercase ${badgeClass}`}>
                      {isExtra ? 'Extra' : isResched ? 'Resched' : t.tag}
                    </span>
                  </button>
                );
              })
            )}
          </div>
          <span className="font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 tabular-nums">
            {formatShortDate(todayIso)}
            {moreCount > 0 ? ` · +${moreCount} more tasks` : upcomingTasks.length === 0 ? ' · All clear' : ''}
          </span>
        </div>

        {/* Window 2: Routine (Week Grid) */}
        <div className="w-full shrink-0 snap-start flex flex-col justify-center">
          <div className="border border-light-outline-variant dark:border-dark-outline-variant rounded-sm overflow-hidden">
            <div className="grid grid-cols-10 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="py-1 text-center font-mono text-[9px] border-r border-light-outline-variant dark:border-dark-outline-variant">
                DAY
              </div>
              {ROUTINE_SLOTS.map((hr) => (
                <div
                  key={hr.hour}
                  className="py-1 text-center font-mono text-[9px] tabular-nums border-r last:border-r-0 border-light-outline-variant dark:border-dark-outline-variant"
                >
                  {hr.label}
                </div>
              ))}
            </div>

            {gridDayIndices.map((dayIdx, rIdx) => {
              const isToday = dayIdx === todayIndex;
              const rowBorder =
                rIdx < gridDayIndices.length - 1
                  ? 'border-b border-light-outline-variant dark:border-dark-outline-variant'
                  : '';
              const dayItems = routines.filter((r) => r.day === dayIdx);
              const cells: React.ReactNode[] = [];
              let hCursor = 8;

              while (hCursor <= 16) {
                const slot = dayItems.find((r) => r.hour === hCursor);
                if (slot) {
                  const span = Math.min(Math.max(slot.span || 1, 1), 17 - hCursor);
                  const spanClass =
                    span === 3 ? 'col-span-3' : span === 2 ? 'col-span-2' : 'col-span-1';
                  const cat: RoutineCategory =
                    slot.category || (slot.course.toLowerCase().includes('lab') ? 'Sessional' : 'Theoretical');
                  const slotColors =
                    cat === 'Sessional'
                      ? 'bg-success/15 dark:bg-success/20 text-light-on-surface dark:text-dark-on-surface border-l-2 border-l-success'
                      : cat === 'Tutorial'
                        ? 'bg-warning/15 dark:bg-warning/20 text-light-on-surface dark:text-dark-on-surface border-l-2 border-l-warning'
                        : cat === 'Assessment'
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-l-2 border-l-light-primary dark:border-l-dark-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-l-2 border-l-light-outline dark:border-l-dark-outline';
                  cells.push(
                    <div
                      key={`${dayIdx}-${hCursor}`}
                      className={`${spanClass} px-0.5 py-1 border-r last:border-r-0 border-light-outline-variant dark:border-dark-outline-variant ${slotColors} flex items-center justify-center text-center leading-tight`}
                    >
                      <span className="font-mono text-[8px] font-bold tracking-tight truncate">
                        {getShortCourseCode(slot.course)}
                      </span>
                    </div>
                  );
                  hCursor += span;
                } else {
                  cells.push(
                    <div
                      key={`${dayIdx}-${hCursor}`}
                      className="col-span-1 py-1 border-r last:border-r-0 border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant/40 dark:text-dark-on-surface-variant/40 flex items-center justify-center font-mono text-[9px]"
                    >
                      ·
                    </div>
                  );
                  hCursor += 1;
                }
              }

              return (
                <div key={dayIdx} className={`grid grid-cols-10 ${rowBorder}`}>
                  <div
                    className={`py-1.5 px-0.5 flex items-center justify-center font-mono text-[9px] font-bold border-r border-light-outline-variant dark:border-dark-outline-variant ${
                      isToday
                        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {DAYS[dayIdx].code}
                  </div>
                  {cells}
                </div>
              );
            })}
          </div>
        </div>

        {/* Window 3: Compact Routine (Today Progression) */}
        <div className="w-full shrink-0 snap-start flex flex-col justify-center gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {progression.length === 0 ? (
            <div className="py-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No classes scheduled for today ({DAYS[todayIndex].code}).
            </div>
          ) : (
            <>
              <div className="flex items-center gap-gutter-sm pb-1">
                <span className="font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 tabular-nums">
                  {doneCount}/{totalCount} Done
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all"
                    style={{ width: `${donePct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                  {donePct}%
                </span>
              </div>

              {progression.slice(0, 5).map(({ item, status, progress }) => {
                const isDone = status === 'done';
                const isActive = status === 'active';
                const cardStyle = isActive
                  ? 'bg-light-primary-container/70 dark:bg-dark-primary-container/60 border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface';
                const label = item.note ? `${item.course} · ${item.note}` : item.course;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-1 px-gutter-sm py-1.5 border rounded-sm ${cardStyle} ${
                      isDone ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        {isDone ? (
                          <span className="w-3.5 h-3.5 shrink-0 rounded-full bg-success text-on-success flex items-center justify-center">
                            <span className="material-symbols-outlined text-[10px]" aria-hidden="true">
                              check
                            </span>
                          </span>
                        ) : isActive ? (
                          <span className="w-3.5 h-3.5 shrink-0 rounded-full border-2 border-light-primary dark:border-dark-primary bg-light-primary/25 dark:bg-dark-primary/25 flex items-center justify-center">
                            <span className="w-1 h-1 rounded-full bg-light-primary dark:bg-dark-primary" />
                          </span>
                        ) : (
                          <span className="w-3.5 h-3.5 shrink-0 rounded-full border border-light-outline dark:border-dark-outline" />
                        )}
                        <span className="w-10 font-mono text-[10px] leading-none tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                          {formatTimeMinutes(item.minuteOfDay ?? item.hour * 60, clock24)}
                        </span>
                        <span className={`font-body text-body-sm leading-none truncate ${isDone ? 'line-through' : ''}`}>
                          {label}
                        </span>
                      </div>
                      {isDone ? (
                        <span className="py-0.5 font-mono text-[10px] leading-none uppercase text-success shrink-0">
                          Done
                        </span>
                      ) : isActive ? (
                        <span className="px-1.5 py-0.5 rounded-xs font-mono text-[10px] leading-none uppercase bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shrink-0 tabular-nums">
                          Now · {progress}%
                        </span>
                      ) : (
                        <span className="py-0.5 font-mono text-[10px] leading-none uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                          Next
                        </span>
                      )}
                    </div>
                    {isActive && (
                      <div className="w-full h-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Footer: Swipe Dots + Open App */}
      <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Widget windows">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={activeSlide === idx}
              aria-label={SLIDE_LABELS[idx]}
              onClick={() => scrollToSlide(idx)}
              className={`h-1.5 rounded-full transition-all ${
                activeSlide === idx
                  ? 'w-5 bg-light-primary dark:bg-dark-primary'
                  : 'w-1.5 bg-light-outline-variant dark:bg-dark-outline-variant hover:bg-light-outline dark:hover:bg-dark-outline'
              }`}
            />
          ))}
          <span className="font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1">
            Swipe
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenApp}
          className="font-mono text-label-sm uppercase text-light-primary dark:text-dark-primary hover:opacity-80 transition-opacity"
        >
          Open app →
        </button>
      </div>
    </div>
  );
};
