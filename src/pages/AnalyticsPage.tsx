import React, { useMemo, useState } from 'react';
import { AppHeader, IconNavButton } from '../components/AppHeader';
import { useDocket } from '../context/DocketContext';
import { DAYS } from '../data/defaults';
import { ActivityKind, AnalyticsPeriod } from '../types';
import { addDaysIso, getOrderedDays, getTaskIso, getWeekDays, getWeekRangeLabel } from '../utils/date';

const PERIODS: { id: AnalyticsPeriod; label: string }[] = [
  { id: 'week', label: 'This Week' },
  { id: 'month', label: '4 Weeks' },
  { id: 'term', label: 'Term' },
];

function activityStyle(kind: ActivityKind) {
  if (kind === 'rescheduled') {
    return {
      icon: 'event_repeat',
      iconColor: 'text-light-primary dark:text-dark-primary',
      badgeClass:
        'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant',
    };
  }
  if (kind === 'extra') {
    return {
      icon: 'add_circle',
      iconColor: 'text-light-primary dark:text-dark-primary',
      badgeClass:
        'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-light-primary dark:border-dark-primary',
    };
  }
  if (kind === 'routine') {
    return {
      icon: 'school',
      iconColor: 'text-warning',
      badgeClass:
        'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface',
    };
  }
  return {
    icon: 'check_circle',
    iconColor: 'text-success',
    badgeClass:
      'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-success',
  };
}

export const AnalyticsPage: React.FC = () => {
  const { visibleTasks, routines, prefs, activity, navigate, todayIso, todayIndex } = useDocket();
  const [period, setPeriod] = useState<AnalyticsPeriod>('week');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(todayIndex);

  const orderedDays = useMemo(() => getOrderedDays(prefs.weekStart), [prefs.weekStart]);

  const data = useMemo(() => {
    const weekDays = getWeekDays(0, prefs.weekStart, todayIso);
    const weekIsoSet = new Set(weekDays.map((day) => day.iso));
    const weekTasks = visibleTasks.filter((task) => weekIsoSet.has(getTaskIso(task)));
    const totalTasks = weekTasks.length;
    const doneTasks = weekTasks.filter((task) => task.done).length;
    const pct = totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);

    const theory = routines.filter((r) => r.category === 'Theoretical');
    const sessional = routines.filter((r) => r.category === 'Sessional');
    const tutorial = routines.filter((r) => r.category === 'Tutorial');
    const extraTasks = weekTasks.filter(
      (t) => t.tag === 'Extra Class' || t.tag === 'Rescheduled'
    );

    const theoryHours = theory.reduce((sum, r) => sum + (r.span || 1), 0);
    const sessionalHours = sessional.reduce((sum, r) => sum + (r.span || 1), 0);
    const tutorialHours = tutorial.reduce((sum, r) => sum + (r.span || 1), 0);
    const extraHours = extraTasks.length;
    const routineHours = theoryHours + sessionalHours + tutorialHours;
    const totalHours = Math.max(routineHours + extraHours, 1);

    const breakdown = [
      {
        label: 'Theory',
        sessions: `${theory.length} lectures`,
        hours: `${theoryHours} hrs`,
        pct: Math.round((theoryHours / totalHours) * 100),
        dotClass: 'bg-light-primary dark:bg-dark-primary',
      },
      {
        label: 'Sessional',
        sessions: `${sessional.length} lab blocks`,
        hours: `${sessionalHours} hrs`,
        pct: Math.round((sessionalHours / totalHours) * 100),
        dotClass: 'bg-success',
      },
      {
        label: 'Tutorial',
        sessions: `${tutorial.length} sessions`,
        hours: `${tutorialHours} hrs`,
        pct: Math.round((tutorialHours / totalHours) * 100),
        dotClass: 'bg-warning',
      },
      {
        label: 'Extra & Resched',
        sessions: `${extraTasks.length} adjustments`,
        hours: `${extraHours} hrs`,
        pct: Math.round((extraHours / totalHours) * 100),
        dotClass: 'bg-light-on-surface dark:bg-dark-on-surface',
      },
    ];

    const days = orderedDays.map((d) => {
      const list = weekTasks.filter((t) => t.day === d.index);
      return {
        dayIndex: d.index,
        short: d.short,
        full: d.fullName,
        done: list.filter((t) => t.done).length,
        total: list.length,
      };
    });

    // Simple consecutive days streak with at least 1 completed task
    let streak = 0;
    for (let offset = 0; offset < 7; offset++) {
      const iso = addDaysIso(todayIso, -offset);
      if (weekTasks.some((task) => getTaskIso(task) === iso && task.done)) streak++;
      else break;
    }

    return {
      rate: `${pct}%`,
      sub: `${doneTasks} of ${totalTasks} tasks done`,
      pct,
      hours: `${routineHours + extraHours} hrs`,
      hoursSub: `${routineHours} routine · ${extraHours} extra`,
      streak: `${streak}d streak`,
      rangeLabel: getWeekRangeLabel(weekDays),
      totalLabel: `${routineHours + extraHours} hrs total`,
      days,
      breakdown,
    };
  }, [visibleTasks, routines, orderedDays, prefs.weekStart, todayIso]);

  const maxTotal = Math.max(...data.days.map((d) => d.total), 1);
  const selectedDay = data.days.find((d) => d.dayIndex === selectedDayIndex) ?? {
    dayIndex: todayIndex,
    short: DAYS[todayIndex].short,
    full: DAYS[todayIndex].fullName,
    done: 0,
    total: 0,
  };

  return (
    <div className="min-h-screen w-full sm:max-w-[480px] sm:mx-auto bg-light-surface dark:bg-dark-surface graph-paper-bg flex flex-col relative pb-gutter-xl">
      <AppHeader
        left={
          <>
            <IconNavButton
              icon="home"
              label="Back to homepage"
              onClick={() => navigate('calendar')}
            />
            <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
              Analytics
            </span>
          </>
        }
      />

      <main className="flex-1 px-gutter-lg pt-gutter-lg flex flex-col gap-section">
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
              Activity &amp; Analytics
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Weekly completion momentum, class load, and recent schedule changes.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Analytics time range"
            className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xs border border-light-outline dark:border-dark-outline rounded-full"
          >
            {PERIODS.map((p) => {
              const isActive = p.id === period;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setPeriod(p.id)}
                  className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm uppercase text-center transition-colors duration-state-change ${
                    isActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>

        {period === 'week' ? (
          <>
        {visibleTasks.length === 0 && routines.length === 0 && activity.length === 0 && (
          <p
            role="status"
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            No activity yet. Add tasks or routines to start building your weekly analytics.
          </p>
        )}

        {/* Key Metric Cards */}
        <section
          key={period}
          aria-label="Key metrics"
          className="grid grid-cols-2 gap-gutter-md items-stretch animate-view-enter"
        >
          <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Completion
              </span>
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                aria-hidden="true"
              >
                task_alt
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {data.rate}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {data.sub}
              </span>
            </div>
            <div className="w-full h-1.5 bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all duration-surface-enter ease-surface-enter"
                style={{ width: `${data.pct}%` }}
              />
            </div>
          </article>

          <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Class Load
              </span>
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                aria-hidden="true"
              >
                schedule
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {data.hours}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {data.hoursSub}
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <span className="px-gutter-sm py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary rounded-xs font-mono text-label-sm uppercase tabular-nums">
                {data.streak}
              </span>
            </div>
          </article>
        </section>

        {/* Completion Rhythm Chart */}
        <section aria-label="Completion rhythm" className="flex flex-col">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-b-0 border-light-outline dark:border-dark-outline rounded-t-sm">
              <span
                className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary inline-block"
                aria-hidden="true"
              />
              <span className="font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface">
                Rhythm
              </span>
            </div>
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums pr-gutter-xs">
              {data.rangeLabel}
            </span>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-tr-sm rounded-b-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="grid grid-cols-7 gap-gutter-xs items-end pt-gutter-sm">
              {data.days.map((d) => {
                const totalH = Math.max(18, Math.round((d.total / maxTotal) * 72));
                const doneH = d.total > 0 ? Math.round((d.done / d.total) * totalH) : 0;
                const isSel = d.dayIndex === selectedDayIndex;
                return (
                  <button
                    key={d.dayIndex}
                    type="button"
                    onClick={() => setSelectedDayIndex(d.dayIndex)}
                    aria-label={`${d.full}: ${d.done} of ${d.total} done`}
                    className={`flex flex-col items-center gap-gutter-xs px-0.5 py-gutter-xs rounded-sm border transition-colors duration-state-change min-w-0 ${
                      isSel
                        ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary'
                        : 'bg-transparent border-transparent hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                    }`}
                  >
                    <span className="font-mono text-[10px] leading-none tracking-tight tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {d.done}/{d.total}
                    </span>
                    <div
                      className="w-4 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xs flex items-end overflow-hidden animate-bar-grow"
                      style={{ height: `${totalH}px` }}
                    >
                      <div
                        className="w-full bg-light-primary dark:bg-dark-primary transition-all duration-surface-enter ease-surface-enter"
                        style={{ height: `${doneH}px` }}
                      />
                    </div>
                    <span className="font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface">
                      {d.short}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                {selectedDay.full}
              </span>
              <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {selectedDay.done} / {selectedDay.total} done
              </span>
            </div>
          </div>
        </section>

        {/* Schedule Breakdown */}
        <section aria-labelledby="section-breakdown-heading" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2
              id="section-breakdown-heading"
              className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Schedule Breakdown
            </h2>
            <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {data.totalLabel}
            </span>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="w-full h-3 bg-light-surface-container dark:bg-dark-surface-container rounded-xs overflow-hidden flex gap-px border border-light-outline-variant dark:border-dark-outline-variant">
              {data.breakdown.map((row) => (
                <div
                  key={row.label}
                  className={`h-full transition-all duration-surface-enter ease-surface-enter ${row.dotClass}`}
                  style={{ width: `${row.pct}%` }}
                />
              ))}
            </div>

            <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.breakdown.map((row, i) => (
                <div
                  key={row.label}
                  className={`${
                    i === 0
                      ? 'pb-gutter-sm'
                      : i === data.breakdown.length - 1
                        ? 'pt-gutter-sm'
                        : 'py-gutter-sm'
                  } flex items-center justify-between gap-gutter-sm`}
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-xs shrink-0 ${row.dotClass}`}
                      aria-hidden="true"
                    />
                    <div className="flex flex-col">
                      <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {row.label}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {row.sessions}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <span className="font-mono text-label-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      {row.hours}
                    </span>
                    <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {row.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Activity Log */}
        <section
          aria-labelledby="section-activity-heading"
          className="flex flex-col gap-gutter-sm pb-gutter-lg"
        >
          <div className="flex items-center justify-between">
            <h2
              id="section-activity-heading"
              className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => navigate('calendar')}
              className="font-mono text-label-sm uppercase text-light-on-surface dark:text-dark-on-surface underline underline-offset-4"
            >
              Open Calendar
            </button>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {activity.length === 0 ? (
              <p className="p-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No recent activity yet.
              </p>
            ) : activity.slice(0, 6).map((item) => {
              const style = activityStyle(item.kind);
              return (
                <div key={item.id} className="p-gutter-md flex items-start justify-between gap-gutter-sm">
                  <div className="flex items-start gap-gutter-sm min-w-0">
                    <span
                      className={`material-symbols-outlined text-title-md shrink-0 mt-0.5 ${style.iconColor}`}
                      aria-hidden="true"
                    >
                      {style.icon}
                    </span>
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {item.title}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-gutter-sm py-gutter-xs border rounded-xs font-mono text-label-sm uppercase ${style.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
          </>
        ) : (
          <section
            role="status"
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col gap-gutter-sm"
          >
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Historical analytics unavailable
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Only weekly analytics are currently available. No sample history is shown for this range.
            </p>
          </section>
        )}
      </main>
    </div>
  );
};
