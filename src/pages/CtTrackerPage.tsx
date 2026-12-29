import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppHeader, IconNavButton } from '../components/AppHeader';
import { useDocket } from '../context/DocketContext';
import { CtEntry, CtStatus } from '../types';

function getBest3Summary(cts: CtEntry[]) {
  const scores = cts
    .filter((ct) => ct.status === 'done' && typeof ct.score === 'number' && !Number.isNaN(ct.score))
    .map((ct) => ct.score as number)
    .sort((a, b) => b - a);
  if (scores.length >= 3) {
    const sum = scores.slice(0, 3).reduce((acc, val) => acc + val, 0);
    const formatted = Number.isInteger(sum) ? String(sum) : sum.toFixed(1);
    return { ready: true, text: `Best 3: ${formatted}/60` };
  }
  const needed = 3 - scores.length;
  return {
    ready: false,
    text:
      scores.length === 0
        ? 'No CTs taken yet'
        : `Need ${needed} more CT${needed > 1 ? 's' : ''} for Best 3`,
  };
}

export const CtTrackerPage: React.FC = () => {
  const {
    ctCourses,
    courseCatalog,
    updateCtEntry,
    resetCtEntry,
    addCtEntry,
    addCtCourse,
    navigate,
  } = useDocket();

  const [editMode, setEditMode] = useState(false);

  // CT modal state
  const [ctModalOpen, setCtModalOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState(ctCourses[0]?.id ?? '');
  const [selectedCtIdx, setSelectedCtIdx] = useState(0);
  const [status, setStatus] = useState<CtStatus>('pending');
  const [scoreStr, setScoreStr] = useState('');
  const [note, setNote] = useState('');

  // Course modal state
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  const [courseFaculty, setCourseFaculty] = useState('');
  const [selectedCatalogCourseId, setSelectedCatalogCourseId] = useState('');
  const [courseCodeError, setCourseCodeError] = useState(false);

  const stats = useMemo(() => {
    let totalSlots = 0;
    let doneCount = 0;
    let scheduledCount = 0;
    let pendingCount = 0;
    ctCourses.forEach((c) => {
      totalSlots += c.cts.length;
      c.cts.forEach((ct) => {
        if (ct.status === 'done') doneCount++;
        else if (ct.status === 'scheduled') scheduledCount++;
        else pendingCount++;
      });
    });
    const pct = totalSlots > 0 ? Math.round((doneCount / totalSlots) * 100) : 0;
    return { totalSlots, doneCount, scheduledCount, pendingCount, pct, remaining: totalSlots - doneCount };
  }, [ctCourses]);

  const syncModalFields = (courseId: string, idx: number) => {
    const c = ctCourses.find((x) => x.id === courseId) ?? ctCourses[0];
    const ct = c?.cts[idx] ?? { status: 'pending' as CtStatus, score: null, note: '' };
    setStatus(ct.status);
    setScoreStr(typeof ct.score === 'number' ? String(ct.score) : '');
    setNote(ct.note || '');
  };

  const openCtModal = (courseId: string, idx: number) => {
    setSelectedCourseId(courseId);
    setSelectedCtIdx(idx);
    syncModalFields(courseId, idx);
    setCtModalOpen(true);
  };

  const handleQuickAddCt = () => {
    let targetCourse = ctCourses[0];
    let targetIdx = 0;
    outer: for (const c of ctCourses) {
      for (let i = 0; i < c.cts.length; i++) {
        if (c.cts[i].status === 'pending') {
          targetCourse = c;
          targetIdx = i;
          break outer;
        }
      }
    }
    if (targetCourse) openCtModal(targetCourse.id, targetIdx);
  };

  const handleAddCt = (courseId: string) => {
    const course = ctCourses.find((item) => item.id === courseId);
    if (!course) return;
    const nextIdx = course.cts.length;
    addCtEntry(courseId);
    openCtModal(courseId, nextIdx);
  };

  const handleSaveCt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    const raw = scoreStr.trim();
    const parsedScore = raw !== '' ? parseFloat(raw) : null;
    updateCtEntry(selectedCourseId, selectedCtIdx, {
      status,
      score: status === 'done' && parsedScore !== null && !Number.isNaN(parsedScore) ? parsedScore : null,
      note: note.trim(),
    });
    setCtModalOpen(false);
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const savedCourse = courseCatalog.find((course) => course.id === selectedCatalogCourseId);
    const code = savedCourse?.code ?? courseCode.trim().toUpperCase();
    if (!code) {
      setCourseCodeError(true);
      return;
    }
    setCourseCodeError(false);
    addCtCourse(code, savedCourse?.faculty || courseFaculty.trim() || undefined, savedCourse?.name);
    setCourseModalOpen(false);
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
              CT Tracker
            </span>
          </>
        }
      />

      <main className="flex-1 px-gutter-lg pt-gutter-lg flex flex-col gap-section">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            CT Tracker
          </h1>
        </section>

        {/* Progress Counter Widget */}
        <section aria-label="CT progress counter" className="flex flex-col">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-b-0 border-light-outline dark:border-dark-outline rounded-t-sm">
              <span
                className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary inline-block"
                aria-hidden="true"
              />
              <span className="font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface">
                CT Progress
              </span>
            </div>
            <span className="font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface tabular-nums pr-gutter-xs">
              {stats.doneCount} / {stats.totalSlots} done
            </span>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-tr-sm rounded-b-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {stats.pct}%
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {stats.remaining} remaining
              </span>
            </div>

            <div className="w-full h-2 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-full overflow-hidden">
              <div
                className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-surface-enter ease-surface-enter"
                style={{ width: `${stats.pct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Done
                </span>
                <span className="font-headline text-title-md text-success tabular-nums">
                  {stats.doneCount}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Scheduled
                </span>
                <span className="font-headline text-title-md text-warning tabular-nums">
                  {stats.scheduledCount}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Unscheduled
                </span>
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {stats.pendingCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Theory Courses Grid */}
        <section aria-labelledby="ct-grid-heading" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2
                id="ct-grid-heading"
                className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Course CT Grid
              </h2>
              {editMode && (
                <span className="px-gutter-sm py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary rounded-xs font-mono text-[10px] uppercase animate-pill-enter">
                  Select a cell
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label="Edit CT cells"
              aria-pressed={editMode}
              onClick={() => setEditMode((e) => !e)}
              className={`inline-flex items-center justify-center w-8 h-8 border border-light-outline dark:border-dark-outline rounded-sm transition-colors duration-state-change ease-state-change ${
                editMode
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                edit
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {ctCourses.length === 0 ? (
              <p className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No courses added yet. Add a course to start tracking class tests.
              </p>
            ) : ctCourses.map((c) => {
              const best3 = getBest3Summary(c.cts);
              const editRing = editMode ? 'ring-1 ring-light-primary dark:ring-dark-primary' : '';

              return (
                <article
                  key={c.id}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md flex flex-col gap-gutter-sm animate-view-enter"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="px-gutter-sm py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline rounded-xs font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface shrink-0">
                      {c.code}
                    </span>
                    <span
                      className={
                        best3.ready
                          ? 'px-gutter-sm py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary rounded-xs font-mono text-label-sm uppercase tabular-nums shrink-0'
                          : 'font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right'
                      }
                    >
                      {best3.text}
                    </span>
                  </div>
                  {c.name && (
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {c.name}
                    </span>
                  )}

                  <div className="grid grid-cols-4 gap-gutter-xs">
                    {c.cts.map((ct, idx) => {
                      const ctLabel = `CT ${idx + 1}`;
                      const handleClick = () => {
                        if (editMode || ct.status === 'pending') {
                          openCtModal(c.id, idx);
                        } else {
                          setEditMode(true);
                          openCtModal(c.id, idx);
                        }
                      };

                      if (ct.status === 'done') {
                        const scoreText = typeof ct.score === 'number' ? `${ct.score}/20` : 'Done';
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={handleClick}
                            className={`${editRing} flex flex-col items-center justify-center gap-gutter-xs p-gutter-sm bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary rounded-sm text-center hover:opacity-90 active:scale-[0.97] transition-all duration-state-change`}
                          >
                            <span className="font-mono text-[11px] uppercase text-light-on-primary-container dark:text-dark-on-primary-container">
                              {ctLabel}
                            </span>
                            <span className="font-mono text-[11px] font-bold tabular-nums text-light-on-primary-container dark:text-dark-on-primary-container">
                              {scoreText}
                            </span>
                          </button>
                        );
                      }

                      if (ct.status === 'scheduled') {
                        const shortNote = ct.note ? ct.note.split('·')[0].trim() : 'Soon';
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={handleClick}
                            className={`${editRing} flex flex-col items-center justify-center gap-gutter-xs p-gutter-sm bg-warning/15 dark:bg-warning/25 border border-warning rounded-sm text-center hover:opacity-90 active:scale-[0.97] transition-all duration-state-change`}
                          >
                            <span className="font-mono text-[11px] uppercase text-light-on-surface dark:text-dark-on-surface">
                              {ctLabel}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums truncate max-w-full">
                              {shortNote}
                            </span>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={handleClick}
                          className={`${editRing} flex flex-col items-center justify-center gap-gutter-xs p-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-sm text-center hover:border-light-outline dark:hover:border-dark-outline active:scale-[0.97] transition-all duration-state-change`}
                        >
                          <span className="font-mono text-[11px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {ctLabel}
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            + Add
                          </span>
                        </button>
                      );
                    })}
                    {editMode && (
                      <button
                        type="button"
                        onClick={() => handleAddCt(c.id)}
                        className="flex min-h-16 flex-col items-center justify-center gap-gutter-xs p-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-dashed border-light-primary dark:border-dark-primary rounded-sm text-center text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          add
                        </span>
                        <span className="font-mono text-[11px] uppercase">Add CT</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* Floating Bottom Action Bar */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-full sm:max-w-[480px] px-gutter-lg pointer-events-none flex items-center justify-between gap-gutter-sm z-30">
        <button
          type="button"
          onClick={() => {
            setCourseCode('');
            setCourseFaculty('');
            setSelectedCatalogCourseId('');
            setCourseCodeError(false);
            setCourseModalOpen(true);
          }}
          className="pointer-events-auto inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-full font-mono text-label-sm uppercase hover:bg-light-surface-container dark:hover:bg-dark-surface-container active:translate-y-px transition-colors duration-state-change ease-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            library_add
          </span>
          <span>Course</span>
        </button>

        <button
          type="button"
          disabled={ctCourses.length === 0}
          onClick={handleQuickAddCt}
          className="pointer-events-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-full font-body text-label-lg hover:opacity-90 active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Add CT</span>
        </button>
      </div>

      {/* Add / Edit CT Modal */}
      {ctModalOpen && createPortal(
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-light-on-surface/40 dark:bg-dark-surface/70 animate-backdrop-enter"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCtModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-[480px] bg-light-surface dark:bg-dark-surface border-t sm:border-x border-light-outline dark:border-dark-outline rounded-t-lg p-gutter-lg flex flex-col gap-gutter-md animate-sheet-enter">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Log Class Test
              </h2>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setCtModalOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleSaveCt} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Course
                  </span>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const nextCourse = ctCourses.find((course) => course.id === nextId);
                      const nextIdx = Math.min(selectedCtIdx, Math.max((nextCourse?.cts.length ?? 1) - 1, 0));
                      setSelectedCourseId(nextId);
                      setSelectedCtIdx(nextIdx);
                      syncModalFields(nextId, nextIdx);
                    }}
                    className="w-full px-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm"
                  >
                    {ctCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    CT Number
                  </span>
                  <select
                    value={selectedCtIdx}
                    onChange={(e) => {
                      const nextIdx = parseInt(e.target.value, 10);
                      setSelectedCtIdx(nextIdx);
                      syncModalFields(selectedCourseId, nextIdx);
                    }}
                    className="w-full px-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm"
                  >
                    {ctCourses
                      .find((course) => course.id === selectedCourseId)
                      ?.cts.map((_, idx) => (
                        <option key={idx} value={idx}>
                          CT {idx + 1}
                        </option>
                      ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CtStatus)}
                    className="w-full px-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                  >
                    <option value="done">Completed</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="pending">Pending</option>
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Marks (/ 20)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    value={scoreStr}
                    onChange={(e) => setScoreStr(e.target.value)}
                    placeholder="e.g. 17"
                    className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-md tabular-nums"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Date or Topic Note
                </span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Dec 28 · Sorting & Trees"
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                />
              </label>

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => {
                    resetCtEntry(selectedCourseId, selectedCtIdx);
                    setCtModalOpen(false);
                  }}
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-error dark:text-red-400 border border-error dark:border-red-400 rounded-sm font-body text-label-lg"
                >
                  Reset slot
                </button>
                <div className="flex items-center gap-gutter-sm ml-auto">
                  <button
                    type="button"
                    onClick={() => setCtModalOpen(false)}
                    className="px-gutter-lg py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-gutter-lg py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
                  >
                    Save CT
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Add Theory Course Modal */}
      {courseModalOpen && createPortal(
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-light-on-surface/40 dark:bg-dark-surface/70 animate-backdrop-enter"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCourseModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-[480px] bg-light-surface dark:bg-dark-surface border-t sm:border-x border-light-outline dark:border-dark-outline rounded-t-lg p-gutter-lg flex flex-col gap-gutter-md animate-sheet-enter">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Add Course
              </h2>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setCourseModalOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleAddCourse} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Use saved course
                </span>
                <select
                  value={selectedCatalogCourseId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedCatalogCourseId(id);
                    const savedCourse = courseCatalog.find((course) => course.id === id);
                    if (savedCourse) {
                      setCourseCode(savedCourse.code);
                      setCourseFaculty(savedCourse.faculty);
                    }
                  }}
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                >
                  <option value="">Enter course details manually</option>
                  {courseCatalog.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} · {course.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Course code
                </span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={courseCode}
                  onChange={(e) => {
                    setCourseCode(e.target.value);
                    if (courseCodeError) setCourseCodeError(false);
                  }}
                  placeholder="e.g. HUM-105"
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-md uppercase"
                />
                {courseCodeError && (
                  <span className="font-body text-body-sm text-error dark:text-red-400">
                    Enter a course code.
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Faculty
                </span>
                <input
                  type="text"
                  value={courseFaculty}
                  onChange={(e) => setCourseFaculty(e.target.value)}
                  placeholder="e.g. Dr. Sen"
                  className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md"
                />
              </label>

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-light-outline dark:border-dark-outline rounded-sm font-body text-label-lg"
                >
                  Add course
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
