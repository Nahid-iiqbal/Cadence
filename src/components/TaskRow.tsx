import React from 'react';
import { Task } from '../types';
import { getTaskDurationLabel } from '../utils/date';

interface TaskRowProps {
  task: Task;
  clock24: boolean;
  compact?: boolean;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  clock24,
  compact = true,
  onToggle,
  onEdit,
}) => {
  const isExtra = task.tag === 'Extra Class';
  const isResched = task.tag === 'Rescheduled';

  const accentClass = isExtra
    ? 'border-l-[3px] border-l-light-primary dark:border-l-dark-primary'
    : isResched
      ? 'border-l-[3px] border-l-warning'
      : '';

  return (
    <div
      className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md ${
        compact ? 'py-gutter-sm' : 'py-gutter-md'
      } ${
        task.done
          ? 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low'
          : 'border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest'
      } border ${accentClass} rounded-sm transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onToggle(task.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle(task.id);
          }
        }}
        className="flex items-center gap-gutter-sm min-w-0 flex-1 cursor-pointer text-left"
      >
        <span
          className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center transition-colors duration-state-change ease-state-change ${
            task.done
              ? 'bg-light-primary dark:bg-dark-primary border-light-outline dark:border-dark-outline text-light-on-primary dark:text-dark-on-primary'
              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline dark:border-dark-outline'
          }`}
          aria-hidden="true"
        >
          {task.done && (
            <span className="material-symbols-outlined text-body-sm animate-check-pop">check</span>
          )}
        </span>
        <div className="flex flex-col min-w-0">
          <span
            className={`font-body text-body-md ${
              task.done
                ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                : 'text-light-on-surface dark:text-dark-on-surface font-semibold'
            }`}
          >
            {task.title}
          </span>
          <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {getTaskDurationLabel(task, clock24)} · {task.tag}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-gutter-xs shrink-0">
        {(isExtra || isResched) && (
          <span
            className={`px-gutter-xs py-0.5 border rounded-xs font-mono text-label-sm uppercase ${
              isExtra
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-outline dark:border-dark-outline'
                : 'bg-warning/15 dark:bg-warning/25 text-light-on-surface dark:text-dark-on-surface border-warning'
            }`}
          >
            {isExtra ? 'Extra' : 'Resched'}
          </span>
        )}
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className="w-6 h-6 inline-flex items-center justify-center rounded-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            more_vert
          </span>
        </button>
      </div>
    </div>
  );
};
