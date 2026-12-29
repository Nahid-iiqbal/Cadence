import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TASK_TAGS } from '../data/defaults';
import { Task, TaskTag } from '../types';
import {
  addDaysIso,
  BASE_WEEK_START_ISO,
  getDayIndexFromIso,
  getTaskIso,
} from '../utils/date';

interface TaskModalProps {
  open: boolean;
  initialDay: number;
  initialDate?: string;
  initialHour: number | null;
  editingTask: Task | null;
  clock24: boolean;
  onClose: () => void;
  onSave: (input: {
    title: string;
    tag: TaskTag;
    day: number;
    date: string;
    hour: number | null;
    minuteOfDay: number | null;
  }) => void;
  onDelete?: (id: string) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  initialDay,
  initialDate,
  initialHour,
  editingTask,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState<TaskTag>('Thesis');
  const [date, setDate] = useState<string>(initialDate || addDaysIso(BASE_WEEK_START_ISO, initialDay));
  const [timeValue, setTimeValue] = useState(
    initialHour === null ? '09:00' : `${String(initialHour).padStart(2, '0')}:00`
  );
  const [allDay, setAllDay] = useState(initialHour === null);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setTag(editingTask.tag);
      setDate(getTaskIso(editingTask));
      const taskStart = editingTask.minuteOfDay ?? (editingTask.hour ?? 9) * 60;
      setTimeValue(`${String(Math.floor(taskStart / 60)).padStart(2, '0')}:${String(taskStart % 60).padStart(2, '0')}`);
      setAllDay(editingTask.hour === null);
    } else {
      setTitle('');
      setTag('Thesis');
      setDate(initialDate || addDaysIso(BASE_WEEK_START_ISO, initialDay));
      setTimeValue(initialHour === null ? '09:00' : `${String(initialHour).padStart(2, '0')}:00`);
      setAllDay(initialHour === null);
    }
  }, [open, editingTask, initialDay, initialDate, initialHour]);

  // Lock background scroll while dialog is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const resolvedDate = date || addDaysIso(BASE_WEEK_START_ISO, initialDay);
    const [selectedHour, selectedMinute] = timeValue.split(':').map(Number);
    const minuteOfDay = allDay ? null : selectedHour * 60 + selectedMinute;
    onSave({
      title: trimmed,
      tag,
      day: getDayIndexFromIso(resolvedDate),
      date: resolvedDate,
      hour: minuteOfDay === null ? null : selectedHour,
      minuteOfDay,
    });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 dark:bg-black/70 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[480px] max-h-full bg-light-surface dark:bg-dark-surface border-t sm:border-x border-light-outline dark:border-dark-outline rounded-t-lg flex flex-col overflow-hidden">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between px-gutter-lg pt-gutter-lg pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {editingTask ? 'Edit task' : 'New task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Task title
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' })}
                placeholder="e.g. Draft CSE-400 methodology"
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Category
              </span>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value as TaskTag)}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              >
                {TASK_TAGS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Date
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm tabular-nums focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Time
                </span>
                <input
                  type="time"
                  required={!allDay}
                  step="60"
                  value={timeValue}
                  onChange={(e) => {
                    setTimeValue(e.target.value);
                    setAllDay(false);
                  }}
                  className="w-full px-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm tabular-nums focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => setAllDay(e.target.checked)}
                className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary focus:ring-light-primary dark:focus:ring-dark-primary"
              />
              All-day task
            </label>
          </div>

          {/* Pinned Footer */}
          <div className="shrink-0 flex items-center justify-between gap-gutter-sm px-gutter-lg py-gutter-md bg-light-surface dark:bg-dark-surface border-t border-light-outline-variant dark:border-dark-outline-variant">
            {editingTask && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingTask.id);
                  onClose();
                }}
                className="px-gutter-md py-gutter-sm bg-error text-on-error border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg hover:opacity-90"
              >
                Delete
              </button>
            )}
            <div className="flex items-center gap-gutter-sm ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-gutter-lg py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-lg py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg hover:opacity-90"
              >
                Save task
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
