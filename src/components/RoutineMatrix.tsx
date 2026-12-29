import React, { useState } from 'react';
import { DAYS, getRoutineSlots, ROUTINE_CATEGORIES } from '../data/defaults';
import { RoutineCategory, RoutineItem } from '../types';
import { formatHour, formatTimeMinutes } from '../utils/date';

interface RoutineMatrixProps {
  routines: RoutineItem[];
  orderedDayIndices: number[];
  todayIndex: number;
  colorCodeByCategory: boolean;
  todayOnlyDefault: boolean;
  clock24: boolean;
  slotStartHour: number;
  slotEndHour: number;
  onToggleColorCode: () => void;
  onAddAt: (dayIdx: number, hour: number) => void;
  onEditItem: (item: RoutineItem) => void;
}

export const RoutineMatrix: React.FC<RoutineMatrixProps> = ({
  routines,
  orderedDayIndices,
  todayIndex,
  colorCodeByCategory,
  todayOnlyDefault,
  clock24,
  slotStartHour,
  slotEndHour,
  onToggleColorCode,
  onAddAt,
  onEditItem,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [expanded, setExpanded] = useState(!todayOnlyDefault);
  const routineSlots = getRoutineSlots(slotStartHour, slotEndHour);

  const todayCount = routines.filter((r) => r.day === todayIndex).length;

  let visibleDayIndices: number[];
  if (editMode) {
    visibleDayIndices = orderedDayIndices;
  } else if (expanded) {
    const core = orderedDayIndices.filter((idx) => idx <= 4 || routines.some((r) => r.day === idx));
    visibleDayIndices = core;
  } else {
    visibleDayIndices = [todayIndex];
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col min-w-0">
            <span className="font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface">
              Main Routine
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {editMode
                ? 'Edit mode · Tap any cell'
                : routines.length === 0
                  ? 'No classes added yet'
                : expanded
                  ? `${routines.length} classes · Fixed weekly schedule`
                  : `Today (${DAYS[todayIndex].code}) · ${todayCount} classes`}
            </span>
          </div>
          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              aria-pressed={colorCodeByCategory}
              onClick={onToggleColorCode}
              className={`px-gutter-sm py-gutter-xs rounded-sm border font-mono text-label-sm uppercase transition-colors duration-state-change ${
                colorCodeByCategory
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-light-outline dark:border-dark-outline font-bold'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              Colors
            </button>
            <button
              type="button"
              aria-pressed={editMode}
              onClick={() => setEditMode((e) => !e)}
              className={`px-gutter-md py-gutter-xs rounded-sm border font-mono text-label-sm uppercase transition-colors duration-state-change ${
                editMode
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-outline dark:border-dark-outline font-bold'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border-light-outline dark:border-dark-outline hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
              }`}
            >
              {editMode ? 'Done' : 'Edit'}
            </button>
          </div>
        </div>

        {colorCodeByCategory && (
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
            {Object.values(ROUTINE_CATEGORIES).map((cat) => (
              <span
                key={cat.label}
                className="inline-flex items-center gap-1.5 font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-xs border border-light-outline dark:border-dark-outline ${cat.dot}`}
                  aria-hidden="true"
                />
                {cat.label}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline dark:border-dark-outline rounded-sm overflow-hidden">
        <div className="px-gutter-md py-1.5 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
          <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {editMode
              ? 'Tap + or any class to edit'
              : `Fixed slots (${formatHour(slotStartHour, clock24)}–${formatHour(slotEndHour, clock24)})`}
          </span>
          <span className="font-mono text-label-sm uppercase text-light-primary dark:text-dark-primary">
            Swipe →
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse table-fixed">
            <colgroup>
              <col className="w-[54px]" />
              {routineSlots.map((s) => (
                <col key={s.hour} className="w-[72px]" />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline dark:border-dark-outline">
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container-low px-1.5 py-2 font-mono text-label-sm font-bold uppercase text-light-on-surface dark:text-dark-on-surface border-r border-light-outline dark:border-dark-outline text-center"
                >
                  Day
                </th>
                {routineSlots.map((s) => (
                  <th
                    key={s.hour}
                    scope="col"
                    className="px-1 py-2 font-mono text-label-sm font-bold text-light-on-surface dark:text-dark-on-surface border-r last:border-r-0 border-light-outline-variant dark:border-dark-outline-variant text-center tabular-nums"
                  >
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {routines.length === 0 && !editMode ? (
                <tr>
                  <td
                    colSpan={routineSlots.length + 1}
                    className="p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    No routine classes yet. Select Edit to add your weekly schedule.
                  </td>
                </tr>
              ) : visibleDayIndices.map((dayIdx) => {
                const d = DAYS[dayIdx];
                const dayRoutines = routines
                  .filter((r) => r.day === dayIdx)
                  .sort((a, b) => (a.minuteOfDay ?? a.hour * 60) - (b.minuteOfDay ?? b.hour * 60));

                const cells: React.ReactNode[] = [];
                let slotIdx = 0;

                while (slotIdx < routineSlots.length) {
                  const slotHour = routineSlots[slotIdx].hour;
                  const starting = dayRoutines.filter((r) => r.hour === slotHour);

                  if (starting.length > 0) {
                    const rawSpan = Math.max(...starting.map((r) => r.span || 1));
                    const span = Math.min(Math.max(rawSpan, 1), routineSlots.length - slotIdx);

                    cells.push(
                      <td
                        key={`${dayIdx}-${slotHour}`}
                        colSpan={span}
                        className={`p-1 align-middle border-r last:border-r-0 border-light-outline-variant dark:border-dark-outline-variant ${
                          span > 1
                            ? 'bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest'
                        }`}
                      >
                        <div className="flex flex-col gap-1">
                          {starting.map((item) => {
                            const catKey: RoutineCategory =
                              item.category ||
                              (item.course.toLowerCase().includes('lab')
                                ? 'Sessional'
                                : 'Theoretical');
                            const catStyle = ROUTINE_CATEGORIES[catKey];
                            const colorClasses = colorCodeByCategory
                              ? catStyle.block
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant';
                            const startMinutes = item.minuteOfDay ?? item.hour * 60;
                            const subParts = [
                              `${formatTimeMinutes(startMinutes, clock24)}–${formatTimeMinutes(startMinutes + (item.span || 1) * 60, clock24)}`,
                              item.note,
                              item.faculty,
                            ].filter(Boolean);

                            if (editMode) {
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  aria-label={`Edit ${item.course} on ${d.code}`}
                                  onClick={() => onEditItem(item)}
                                  className={`w-full px-1.5 py-1 rounded-xs border text-center flex flex-col items-center justify-center gap-0.5 ${colorClasses} hover:opacity-85 cursor-pointer ring-1 ring-light-outline/30 dark:ring-dark-outline/30`}
                                >
                                  <span className="font-body text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface leading-tight">
                                    {item.course}
                                  </span>
                                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                                    {subParts.join(' · ')}
                                  </span>
                                </button>
                              );
                            }

                            return (
                              <div
                                key={item.id}
                                className={`w-full px-1.5 py-1 rounded-xs border text-center flex flex-col items-center justify-center gap-0.5 ${colorClasses}`}
                              >
                                <span className="font-body text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface leading-tight">
                                  {item.course}
                                </span>
                                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                                  {subParts.join(' · ')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    );
                    slotIdx += span;
                  } else {
                    cells.push(
                      <td
                        key={`${dayIdx}-${slotHour}`}
                        className="p-0 border-r last:border-r-0 border-light-outline-variant dark:border-dark-outline-variant h-[64px] align-middle"
                      >
                        {editMode && (
                          <button
                            type="button"
                            aria-label={`Add class on ${d.code} at ${formatHour(slotHour, clock24)}`}
                            onClick={() => onAddAt(dayIdx, slotHour)}
                            className="w-full h-full flex items-center justify-center font-mono text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors"
                          >
                            +
                          </button>
                        )}
                      </td>
                    );
                    slotIdx += 1;
                  }
                }

                return (
                  <tr
                    key={dayIdx}
                    className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant animate-view-enter"
                  >
                    <th
                      scope="row"
                      className={`sticky left-0 z-10 px-1.5 py-2 border-r border-light-outline dark:border-dark-outline font-mono text-label-sm font-bold uppercase text-center align-middle ${
                        dayIdx === todayIndex
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {d.code}
                    </th>
                    {cells}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!editMode && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm uppercase text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors flex items-center justify-center gap-gutter-xs"
          >
            <span>{expanded ? 'Show today only' : 'Extend entire routine'}</span>
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              {expanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        )}
      </section>
    </div>
  );
};
