import React, { useEffect, useState } from 'react';
import { DAYS } from '../data/defaults';
import { CourseCatalogEntry, RoutineCategory, RoutineItem } from '../types';

interface RoutineModalProps {
  open: boolean;
  initialDay: number;
  initialHour: number;
  editingItem: RoutineItem | null;
  courses: CourseCatalogEntry[];
  onClose: () => void;
  onSave: (input: {
    course: string;
    faculty: string;
    note: string;
    day: number;
    hour: number;
    minuteOfDay: number;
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
  courses,
  onClose,
  onSave,
  onDelete,
}) => {
  const [course, setCourse] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [faculty, setFaculty] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(initialDay);
  const [timeValue, setTimeValue] = useState(`${String(initialHour).padStart(2, '0')}:00`);
  const [category, setCategory] = useState<RoutineCategory>('Theoretical');
  const [span, setSpan] = useState('1');
  const [durationError, setDurationError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setCourse(editingItem.course);
      setSelectedCourseId(
        courses.find((savedCourse) => editingItem.course === `${savedCourse.code} · ${savedCourse.name}`)
          ?.id ?? ''
      );
      setFaculty(editingItem.faculty);
      setNote(editingItem.note);
      setDay(editingItem.day);
      const startMinutes = editingItem.minuteOfDay ?? editingItem.hour * 60;
      setTimeValue(
        `${String(Math.floor(startMinutes / 60)).padStart(2, '0')}:${String(startMinutes % 60).padStart(2, '0')}`
      );
      setCategory(editingItem.category);
      setSpan(String(editingItem.span));
    } else {
      setCourse('');
      setSelectedCourseId('');
      setFaculty('');
      setNote('');
      setDay(initialDay);
      setTimeValue(`${String(initialHour).padStart(2, '0')}:00`);
      setCategory('Theoretical');
      setSpan('1');
    }
    setDurationError('');
  }, [open, editingItem, initialDay, initialHour, courses]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const [selectedHour, selectedMinute] = timeValue.split(':').map(Number);
    const duration = Number(span);
    if (
      !course.trim() ||
      !faculty.trim() ||
      !/^\d{2}:\d{2}$/.test(timeValue) ||
      selectedHour > 23 ||
      selectedMinute > 59 ||
      !/^\d+$/.test(span) ||
      !Number.isSafeInteger(duration) ||
      duration < 1
    ) {
      setDurationError('Duration must be a positive whole number of hours.');
      return;
    }
    onSave({
      course: course.trim(),
      faculty: faculty.trim(),
      note: note.trim(),
      day,
      hour: selectedHour,
      minuteOfDay: selectedHour * 60 + selectedMinute,
      span: duration,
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
              Use saved course
            </span>
            <select
              value={selectedCourseId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedCourseId(id);
                const savedCourse = courses.find((item) => item.id === id);
                if (!savedCourse) return;
                setCourse(`${savedCourse.code} · ${savedCourse.name}`);
                setFaculty(savedCourse.faculty);
                setNote(savedCourse.room);
                if (savedCourse.span !== undefined) setSpan(String(savedCourse.span));
              }}
              className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
            >
              <option value="">Enter course details manually</option>
              {courses.map((savedCourse) => (
                <option key={savedCourse.id} value={savedCourse.id}>
                  {savedCourse.code} · {savedCourse.name}
                </option>
              ))}
            </select>
          </label>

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
                Class time
              </span>
              <input
                type="time"
                step="60"
                required
                value={timeValue}
                onChange={(e) => setTimeValue(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm tabular-nums focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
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
                Duration (hours)
              </span>
              <input
                type="text"
                inputMode="numeric"
                required
                pattern="[0-9]+"
                value={span}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) {
                    setSpan(e.target.value);
                    setDurationError('');
                  }
                }}
                placeholder="e.g. 2"
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
              {durationError && (
                <span role="alert" className="font-body text-body-sm text-error dark:text-red-400">
                  {durationError}
                </span>
              )}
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
