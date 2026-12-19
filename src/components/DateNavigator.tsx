import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import { formatFullDate, shiftDate, getWeekDays, getTodayKey } from '../utils/dateUtils';
import { Target, GenderMode } from '../types';

interface DateNavigatorProps {
  currentDateKey: string;
  onSelectDate: (dateKey: string) => void;
  allTargets: Target[];
  gender: GenderMode;
}

export const DateNavigator: React.FC<DateNavigatorProps> = ({
  currentDateKey,
  onSelectDate,
  allTargets,
  gender,
}) => {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const { relative, dayOfWeek, formattedDate } = formatFullDate(currentDateKey);
  const todayKey = getTodayKey();
  const isToday = currentDateKey === todayKey;
  const isGirl = gender === 'girl';

  const weekDays = getWeekDays(currentDateKey, 7);

  // Quick summary for each day in strip
  const getDayTargetInfo = (dayKey: string) => {
    const dayTargets = allTargets.filter((t) => t.date === dayKey);
    const total = dayTargets.length;
    const completed = dayTargets.filter((t) => t.completed).length;
    return {
      hasTargets: total > 0,
      allDone: total > 0 && completed === total,
      total,
      completed,
    };
  };

  const handlePrevDay = () => {
    onSelectDate(shiftDate(currentDateKey, -1));
  };

  const handleNextDay = () => {
    onSelectDate(shiftDate(currentDateKey, 1));
  };

  const selectedRingClass = isGirl ? 'ring-2 ring-rose-500/70' : 'ring-2 ring-sky-500/70';
  const relativeBadgeClass = isGirl ? 'text-rose-500 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400';
  const todayButtonClass = isGirl
    ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-800/60'
    : 'text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 border-sky-200 dark:border-sky-800/60';

  return (
    <div className="w-full bg-white dark:bg-zinc-900/90 border border-zinc-200/90 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-xs transition-all">
      {/* Upper Date Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl">
            <button
              onClick={handlePrevDay}
              aria-label="Previous day"
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-700/80 transition-all cursor-pointer"
              title="Previous Day (Left arrow)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextDay}
              aria-label="Next day"
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-700/80 transition-all cursor-pointer"
              title="Next Day (Right arrow)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 font-sans">
                {dayOfWeek}
              </h2>
              {relative && (
                <span className={`text-xs font-semibold ${relativeBadgeClass}`}>
                  · {relative}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
              {formattedDate}
            </p>
          </div>
        </div>

        {/* Date actions: Jump to date picker & Return to Today */}
        <div className="flex items-center gap-2 self-end sm:self-center">
          {!isToday && (
            <button
              onClick={() => onSelectDate(todayKey)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${todayButtonClass}`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Today</span>
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => {
                if (dateInputRef.current) {
                  try {
                    dateInputRef.current.showPicker();
                  } catch {
                    dateInputRef.current.focus();
                  }
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200/80 dark:hover:bg-zinc-750 transition-colors cursor-pointer"
              title="Pick a specific date"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>Pick Date</span>
            </button>
            <input
              ref={dateInputRef}
              type="date"
              value={currentDateKey}
              onChange={(e) => {
                if (e.target.value) {
                  onSelectDate(e.target.value);
                }
              }}
              className="sr-only"
              aria-label="Pick date"
            />
          </div>
        </div>
      </div>

      {/* 7-Day Quick Strip */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 pt-3">
        {weekDays.map((day) => {
          const info = getDayTargetInfo(day.dateKey);
          return (
            <button
              key={day.dateKey}
              onClick={() => onSelectDate(day.dateKey)}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all cursor-pointer ${
                day.isSelected
                  ? `bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold shadow-xs ${selectedRingClass}`
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
              title={`${day.dateKey} (${info.completed}/${info.total} done)`}
            >
              <span className="text-[10px] tracking-wider uppercase opacity-75 font-semibold">
                {day.dayShort}
              </span>
              <span className="text-sm sm:text-base font-semibold tabular-nums mt-0.5">
                {day.dayNumber}
              </span>

              {/* Progress dot */}
              <div className="h-1.5 mt-1 flex items-center justify-center">
                {info.hasTargets ? (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      info.allDone
                        ? isGirl
                          ? 'bg-rose-500'
                          : 'bg-emerald-500'
                        : day.isSelected
                        ? isGirl
                          ? 'bg-pink-400'
                          : 'bg-amber-400'
                        : 'bg-zinc-400 dark:bg-zinc-600'
                    }`}
                  />
                ) : (
                  <span className="w-1 h-1 rounded-full bg-transparent" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
