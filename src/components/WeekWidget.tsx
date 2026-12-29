import React from 'react';
import { CalendarMode, DayMeta, Task } from '../types';
import { getTaskIso } from '../utils/date';

interface WeekWidgetProps {
  orderedDays: (DayMeta & { iso: string })[];
  tasks: Task[];
  selectedIso: string;
  activeMode: CalendarMode;
  onSelectDay: (dayIso: string, dayIndex: number) => void;
}

export const WeekWidget: React.FC<WeekWidgetProps> = ({
  orderedDays,
  tasks,
  selectedIso,
  activeMode,
  onSelectDay,
}) => {
  const weekIsoSet = new Set(orderedDays.map((d) => d.iso));
  const weekTasks = tasks.filter((t) => weekIsoSet.has(getTaskIso(t)));
  const total = weekTasks.length;
  const done = weekTasks.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <section aria-label="Weekly overview widget" className="flex flex-col">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-b-0 border-light-outline dark:border-dark-outline rounded-t-sm">
          <span
            className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary inline-block"
            aria-hidden="true"
          />
          <span className="font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface">
            Week Widget
          </span>
        </div>
        <span className="font-mono text-label-sm uppercase text-light-primary dark:text-dark-primary font-bold tabular-nums pr-gutter-xs">
          {done} / {total} done
        </span>
      </div>

      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-b-sm rounded-tr-sm p-gutter-md flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tap a day to focus its schedule.
          </p>
          <span className="font-mono text-label-sm font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {pct}%
          </span>
        </div>

        <div className="grid grid-cols-7 gap-gutter-xs items-end pt-gutter-xs">
          {orderedDays.map((d) => {
            const dayTasks = weekTasks.filter((t) => getTaskIso(t) === d.iso);
            const dayDone = dayTasks.filter((t) => t.done).length;
            const totalCount = dayTasks.length;
            const isSelected = d.iso === selectedIso && activeMode !== 'lists';
            const barHeight = Math.max(12, Math.min(44, totalCount * 13));
            const fillPct = totalCount === 0 ? 0 : Math.round((dayDone / totalCount) * 100);

            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onSelectDay(d.iso, d.index)}
                aria-label={`${d.code} ${d.date}: ${dayDone} of ${totalCount} tasks done`}
                className={`flex flex-col items-center gap-gutter-xs p-gutter-xs rounded-sm border transition-colors duration-state-change ease-state-change ${
                  isSelected
                    ? 'border-light-outline dark:border-dark-outline bg-light-primary-container dark:bg-dark-primary-container'
                    : 'border-transparent hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                }`}
              >
                <span
                  className={`font-mono text-label-sm tabular-nums ${
                    isSelected
                      ? 'text-light-on-primary-container dark:text-dark-on-primary-container font-bold'
                      : d.isToday
                        ? 'text-light-primary dark:text-dark-primary font-bold'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {totalCount}
                </span>
                <div className="w-full h-11 flex items-end justify-center">
                  <div
                    className="w-4 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xs overflow-hidden flex flex-col justify-end animate-bar-grow"
                    style={{ height: `${barHeight}px` }}
                  >
                    <div
                      className="w-full bg-light-primary dark:bg-dark-primary transition-all duration-surface-enter ease-surface-enter"
                      style={{ height: `${fillPct}%` }}
                    />
                  </div>
                </div>
                <span
                  className={`font-mono text-label-sm uppercase ${
                    isSelected || d.isToday
                      ? 'text-light-on-surface dark:text-dark-on-surface font-bold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {d.short} {d.date}
                </span>
              </button>
            );
          })}
        </div>
      </article>
    </section>
  );
};
