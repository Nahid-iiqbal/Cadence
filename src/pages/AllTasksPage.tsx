import React, { useMemo, useState } from 'react';
import { AppHeader, IconNavButton } from '../components/AppHeader';
import { TaskModal } from '../components/TaskModal';
import { TaskRow } from '../components/TaskRow';
import { useDocket } from '../context/DocketContext';
import { TASK_TAGS } from '../data/defaults';
import { Task, TaskTag } from '../types';
import { formatShortDate, getTaskIso, getTaskSortMinutes } from '../utils/date';

type FilterMode = 'all' | 'pending' | 'done' | 'today' | 'upcoming' | 'overdue';

const FILTERS: { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'done', label: 'Done' },
];

export const AllTasksPage: React.FC = () => {
  const { visibleTasks, prefs, toggleTask, addTask, updateTask, deleteTask, navigate, todayIso, todayIndex } =
    useDocket();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [tagFilter, setTagFilter] = useState<TaskTag | 'ALL'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const counts = useMemo(() => {
    const done = visibleTasks.filter((t) => t.done).length;
    const pending = visibleTasks.length - done;
    const overdue = visibleTasks.filter((t) => !t.done && getTaskIso(t) < todayIso).length;
    return { total: visibleTasks.length, done, pending, overdue };
  }, [visibleTasks, todayIso]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = visibleTasks.filter((t) => {
      const iso = getTaskIso(t);
      if (filter === 'pending' && t.done) return false;
      if (filter === 'done' && !t.done) return false;
      if (filter === 'today' && iso !== todayIso) return false;
      if (filter === 'upcoming' && (t.done || iso <= todayIso)) return false;
      if (filter === 'overdue' && (t.done || iso >= todayIso)) return false;
      if (tagFilter !== 'ALL' && t.tag !== tagFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.tag.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const map = new Map<string, Task[]>();
    filtered
      .sort((a, b) => {
        const da = getTaskIso(a);
        const db = getTaskIso(b);
        if (da !== db) return da.localeCompare(db);
        return getTaskSortMinutes(a) - getTaskSortMinutes(b);
      })
      .forEach((t) => {
        const iso = getTaskIso(t);
        const list = map.get(iso) ?? [];
        list.push(t);
        map.set(iso, list);
      });

    return Array.from(map.entries());
  }, [visibleTasks, filter, tagFilter, query]);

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
              All Tasks
            </span>
          </>
        }
      />

      <main className="flex-1 px-gutter-lg pt-gutter-lg flex flex-col gap-gutter-lg">
        <section className="flex items-end justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
              All Tasks
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {counts.pending} pending · {counts.done} done
              {counts.overdue > 0 ? ` · ${counts.overdue} overdue` : ''}
            </p>
          </div>
          <span className="font-mono text-label-sm uppercase text-light-primary dark:text-dark-primary font-bold tabular-nums">
            {counts.total} total
          </span>
        </section>

        {/* Search & Tag Filter */}
        <section className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <div className="relative flex-1">
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks..."
                className="w-full pl-9 pr-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant border border-light-outline dark:border-dark-outline rounded-sm font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value as TaskTag | 'ALL')}
              className="px-gutter-sm py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm font-mono text-body-sm"
            >
              <option value="ALL">All tags</option>
              {TASK_TAGS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 px-gutter-md py-gutter-xs rounded-full border font-mono text-label-sm uppercase transition-colors duration-state-change ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-outline dark:border-dark-outline'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Grouped Task List */}
        <section className="flex flex-col gap-gutter-md animate-view-enter" key={`${filter}-${tagFilter}`}>
          {grouped.length === 0 ? (
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
              <span
                className="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                aria-hidden="true"
              >
                task_alt
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {visibleTasks.length === 0
                  ? 'No tasks yet. Add a task to get started.'
                  : 'No tasks match this filter.'}
              </p>
            </div>
          ) : (
            grouped.map(([iso, items]) => {
              const isToday = iso === todayIso;
              const isPast = iso < todayIso;
              return (
                <section
                  key={iso}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm overflow-hidden"
                >
                  <header
                    className={`px-gutter-md py-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between ${
                      isToday
                        ? 'bg-light-primary-container dark:bg-dark-primary-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`font-mono text-label-sm font-bold uppercase tabular-nums ${
                          isToday
                            ? 'text-light-on-primary-container dark:text-dark-on-primary-container'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {formatShortDate(iso)}
                      </span>
                      {isToday && (
                        <span className="px-gutter-xs py-0.5 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary rounded-xs font-mono text-[10px] uppercase">
                          Today
                        </span>
                      )}
                      {!isToday && isPast && items.some((t) => !t.done) && (
                        <span className="px-gutter-xs py-0.5 bg-error/15 text-error dark:text-red-400 border border-error dark:border-red-400 rounded-xs font-mono text-[10px] uppercase">
                          Past due
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {items.filter((t) => t.done).length}/{items.length}
                    </span>
                  </header>

                  <div className="p-gutter-sm flex flex-col gap-gutter-xs">
                    {items.map((t) => (
                      <TaskRow
                        key={t.id}
                        task={t}
                        clock24={prefs.clock24}
                        onToggle={toggleTask}
                        onEdit={(task) => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </section>
      </main>

      {/* Floating Circular + FAB */}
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
        initialDay={todayIndex}
        initialDate={todayIso}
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
