import React, { useEffect, useState } from 'react';
import { DAYS, ROUTINE_SLOTS } from '../data/defaults';
import { RoutineCategory, RoutineItem } from '../types';
import { formatHour } from '../utils/date';

interface RoutineModalProps {
  open: boolean;
  initialDay: number;
  initialHour: number;
  editingItem: RoutineItem | null;
  clock24: boolean;
  onClose: () => void;
  onSave: (input: {
    course: string;
    faculty: string;
    note: string;
    day: number;
    hour: number;
    span: number;
    category: RoutineCategory;
  }) => void;
  onDelete: (id: string) => void;
}

export const RoutineModal: React.FC<RoutineModalProps> = ({
  open,
  initialDay,
  initialHour,
  editingItem,
  clock24,
  onClose,
  onSave,
  onDelete,
}) => {
  const [course, setCourse] = useState('');
  const [faculty, setFaculty] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(initialDay);
  const [hour, setHour] = useState(initialHour);
  const [category, setCategory] = useState<RoutineCategory>('Theoretical');
  const [span, setSpan] = useState(1);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setCourse(editingItem.course);
      setFaculty(editingItem.faculty);
      setNote(editingItem.note);
      setDay(editingItem.day);
      setHour(editingItem.hour);
      setCategory(editingItem.category);
      setSpan(editingItem.span);
    } else {
      setCourse('');
      setFaculty('');
      setNote('');
      setDay(initialDay);
      setHour(initialHour);
      setCategory('Theoretical');
      setSpan(1);
    }
  }, [open, editingItem, initialDay, initialHour]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!course.trim() || !faculty.trim()) return;
    onSave({
      course: course.trim(),
      faculty: faculty.trim(),
      note: note.trim(),
      day,
      hour,
      span,
      category,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-light-on-surface/40 dark:bg-dark-surface/70 animate-backdrop-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[480px] bg-light-surface dark:bg-dark-surface border-t sm:border-x border-light-outline dark:border-dark-outline rounded-t-lg p-gutter-lg flex flex-col gap-gutter-md animate-sheet-enter">
        <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {editingItem ? 'Edit class' : 'Add class'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close routine dialog"
            className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Course name
            </span>
            <input
              type="text"
              required
              autoFocus
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="e.g. CSE-401 · Compiler Design"
              className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Faculty
            </span>
            <input
              type="text"
              required
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              placeholder="e.g. Dr. Mahbub"
              className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Room / Note (optional)
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Room 107 · WNL"
              className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Day
              </span>
              <select
                value={day}
                onChange={(e) => setDay(parseInt(e.target.value, 10))}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              >
                {DAYS.map((d) => (
                  <option key={d.index} value={d.index}>
                    {d.fullName}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Fixed time
              </span>
              <select
                value={hour}
                onChange={(e) => setHour(parseInt(e.target.value, 10))}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm tabular-nums focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              >
                {ROUTINE_SLOTS.map((s) => (
                  <option key={s.hour} value={s.hour}>
                    {formatHour(s.hour, clock24)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RoutineCategory)}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              >
                <option value="Theoretical">Theoretical</option>
                <option value="Sessional">Sessional</option>
                <option value="Tutorial">Tutorial</option>
                <option value="Assessment">Assessment</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Duration (slots)
              </span>
              <select
                value={span}
                onChange={(e) => setSpan(parseInt(e.target.value, 10))}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              >
                <option value={1}>1 hour (Lecture)</option>
                <option value={2}>2 hours (Lab)</option>
                <option value={3}>3 hours (Lab)</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            {editingItem && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingItem.id);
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
                Save routine
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
