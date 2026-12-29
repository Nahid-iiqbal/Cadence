import React from 'react';
import { ReminderToast as ReminderToastData } from '../types';

interface ReminderToastProps {
  reminder: ReminderToastData | null;
  onMarkDone?: (taskId: string) => void;
  onReschedule?: (taskId: string) => void;
  onDismiss: () => void;
}

export const ReminderToast: React.FC<ReminderToastProps> = ({
  reminder,
  onMarkDone,
  onReschedule,
  onDismiss,
}) => {
  if (!reminder) return null;

  const isPost = reminder.kind === 'post';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] sm:max-w-[456px] z-50 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline border-l-[4px] border-l-light-primary dark:border-l-dark-primary rounded-sm p-gutter-md flex flex-col gap-gutter-sm animate-pill-enter"
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex items-start gap-gutter-sm min-w-0">
          <span
            className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary shrink-0 mt-0.5"
            aria-hidden="true"
          >
            {isPost ? 'alarm' : 'notifications_active'}
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-wider text-light-primary dark:text-dark-primary font-bold">
              {isPost ? "Time's up" : 'Upcoming reminder'}
            </span>
            <span className="font-body text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {reminder.title}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {reminder.subtitle}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss reminder"
          className="w-6 h-6 inline-flex items-center justify-center rounded-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      {reminder.taskId && (
        <div className="flex items-center justify-end gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
          {onReschedule && (
            <button
              type="button"
              onClick={() => {
                onReschedule(reminder.taskId!);
                onDismiss();
              }}
              className="px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm uppercase"
            >
              Reschedule
            </button>
          )}
          {isPost && onMarkDone && (
            <button
              type="button"
              onClick={() => {
                onMarkDone(reminder.taskId!);
                onDismiss();
              }}
              className="px-gutter-sm py-gutter-xs bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm uppercase"
            >
              Complete
            </button>
          )}
        </div>
      )}
    </div>
  );
};
