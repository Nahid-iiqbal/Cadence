import React, { useState } from 'react';
import { CourseCatalogEntry } from '../types';

type CourseDetails = Omit<CourseCatalogEntry, 'id' | 'span'> & {
  span: number;
};

interface CourseCatalogProps {
  courses: CourseCatalogEntry[];
  onAdd: (course: CourseDetails) => void;
  onUpdate: (id: string, course: CourseDetails) => void;
}

export const CourseCatalog: React.FC<CourseCatalogProps> = ({ courses, onAdd, onUpdate }) => {
  const [editingCourse, setEditingCourse] = useState<CourseCatalogEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [faculty, setFaculty] = useState('');
  const [room, setRoom] = useState('');
  const [span, setSpan] = useState('1');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditingCourse(null);
    setCode('');
    setName('');
    setFaculty('');
    setRoom('');
    setSpan('1');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (course: CourseCatalogEntry) => {
    setEditingCourse(course);
    setCode(course.code);
    setName(course.name);
    setFaculty(course.faculty);
    setRoom(course.room);
    setSpan(String(course.span ?? 1));
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedCode = code.trim().toUpperCase();
    const normalizedName = name.trim();
    const duration = Number(span);
    if (
      !normalizedCode ||
      !normalizedName ||
      !/^\d+$/.test(span) ||
      !Number.isSafeInteger(duration) ||
      duration < 1
    ) {
      setError('Enter the course details and a positive whole-hour duration.');
      return;
    }
    if (
      courses.some(
        (course) =>
          course.id !== editingCourse?.id &&
          course.code.toLocaleLowerCase() === normalizedCode.toLocaleLowerCase()
      )
    ) {
      setError('A course with this code already exists.');
      return;
    }

    const details = {
      code: normalizedCode,
      name: normalizedName,
      faculty: faculty.trim(),
      room: room.trim(),
      span: duration,
    };
    if (editingCourse) onUpdate(editingCourse.id, details);
    else onAdd(details);
    setModalOpen(false);
  };

  return (
    <>
      <section aria-labelledby="course-catalog-heading" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              id="course-catalog-heading"
              className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Course Catalog
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Save course details once to reuse them in your routine and CT tracker.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            Add course
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          {courses.length === 0 ? (
            <p className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No saved courses yet.
            </p>
          ) : (
            courses.map((course) => (
              <article
                key={course.id}
                className="flex items-center justify-between gap-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md"
              >
                <div className="min-w-0 flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {course.code} · {course.name}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {[
                      course.span && course.span > 1 ? `${course.span} hours` : '',
                      course.faculty,
                      course.room,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${course.code}`}
                  onClick={() => openEdit(course)}
                  className="shrink-0 w-8 h-8 inline-flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline rounded-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    edit
                  </span>
                </button>
              </article>
            ))
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 dark:bg-black/70"
          onClick={(event) => {
            if (event.target === event.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-[480px] bg-light-surface dark:bg-dark-surface border-t sm:border-x border-light-outline dark:border-dark-outline rounded-t-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                {editingCourse ? 'Edit course' : 'Add course'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close course form"
                className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Course code
                </span>
                <input
                  required
                  autoFocus
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="e.g. CSE-401"
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-md uppercase"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Course name
                </span>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Compiler Design"
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Faculty
                  </span>
                  <input
                    value={faculty}
                    onChange={(event) => setFaculty(event.target.value)}
                    placeholder="Optional"
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Room
                  </span>
                  <input
                    value={room}
                    onChange={(event) => setRoom(event.target.value)}
                    placeholder="Optional"
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                  />
                </label>
              </div>

              <div>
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
                    onChange={(event) => {
                      if (/^\d*$/.test(event.target.value)) setSpan(event.target.value);
                    }}
                    placeholder="e.g. 2"
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                  />
                </label>
              </div>

              {error && (
                <p role="alert" className="font-body text-body-sm text-error dark:text-red-400">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
                >
                  Save course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
