import React from 'react';
import { Target as TargetIcon, ArrowRight, Sparkles } from 'lucide-react';
import { Target, GenderMode } from '../types';
import { getTodayKey } from '../utils/dateUtils';

interface DailyProgressCardProps {
  currentDateKey: string;
  targets: Target[];
  allTargets: Target[];
  onCarryOverYesterdayTasks?: () => void;
  yesterdayIncompleteCount: number;
  gender: GenderMode;
}

export const DailyProgressCard: React.FC<DailyProgressCardProps> = ({
  currentDateKey,
  targets,
  onCarryOverYesterdayTasks,
  yesterdayIncompleteCount,
  gender,
}) => {
  const total = targets.length;
  const completed = targets.filter((t) => t.completed).length;
  const pending = total - completed;
  const highPriorityPending = targets.filter((t) => !t.completed && t.priority === 'high').length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Calculate total focus time logged on this day's targets
  const totalTimeSeconds = targets.reduce((sum, t) => sum + (t.timeSpentSeconds || 0), 0);
  const totalFocusedMinutes = Math.floor(totalTimeSeconds / 60);

  const isToday = currentDateKey === getTodayKey();
  const isGirl = gender === 'girl';

  // Circular gauge calculations
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  let statusPhrase = 'No targets scheduled yet';
  if (total > 0) {
    if (percent === 100) {
      statusPhrase = isGirl
        ? 'All targets conquered · Pure brilliance and radiance'
        : 'All targets accomplished · Flawless execution today';
    } else if (percent >= 75) {
      statusPhrase = 'Almost there · Final stretch of the day';
    } else if (percent >= 50) {
      statusPhrase = 'Past halfway · Great momentum building';
    } else if (highPriorityPending > 0) {
      statusPhrase = `${highPriorityPending} high priority target${highPriorityPending > 1 ? 's' : ''} awaiting action`;
    } else {
      statusPhrase = `${pending} target${pending > 1 ? 's' : ''} in queue for today`;
    }
  }

  const accentColor = isGirl ? '#f43f5e' : '#0284c7';
  const labelAccentClass = isGirl ? 'text-rose-500 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400';
  const glowColorClass = isGirl ? 'bg-rose-500/10 dark:bg-rose-500/10' : 'bg-sky-500/10 dark:bg-cyan-500/10';

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-white to-zinc-50/80 dark:from-zinc-900/90 dark:to-zinc-950 border border-zinc-200/90 dark:border-zinc-800/80 p-5 sm:p-6 shadow-xs transition-colors">
      {/* Subtle background glow tailored to gender mode */}
      <div className={`absolute -top-12 -right-12 w-48 h-48 ${glowColorClass} rounded-full blur-3xl pointer-events-none transition-colors duration-500`} />

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        {/* Left side: Metrics & Status */}
        <div className="flex-1 space-y-3">
          <div className={`flex items-center gap-2 text-xs font-semibold ${labelAccentClass}`}>
            <TargetIcon className="w-4 h-4" />
            <span>DAILY PROGRESS & FOCUS</span>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 font-sans tabular-nums">
                {completed}
              </span>
              <span className="text-xl sm:text-2xl font-bold text-zinc-400 dark:text-zinc-500 tabular-nums">
                / {total}
              </span>
              <span className="ml-1 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                targets done
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1">
              {statusPhrase}
            </p>
          </div>

          {/* Quick Stat Indicators */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 pt-1">
            <span className="tabular-nums">
              <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">{pending}</strong> remaining
            </span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="tabular-nums">
              <strong className="text-amber-600 dark:text-amber-400 font-semibold">{highPriorityPending}</strong> high priority
            </span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="tabular-nums">
              <strong className={labelAccentClass}>{percent}%</strong> completion
            </span>
            {totalFocusedMinutes > 0 && (
              <>
                <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="tabular-nums">
                  <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">{totalFocusedMinutes}m</strong> timer logged
                </span>
              </>
            )}
          </div>

          {/* Yesterday rollover recommendation if today */}
          {isToday && yesterdayIncompleteCount > 0 && onCarryOverYesterdayTasks && (
            <div className="pt-2">
              <button
                onClick={onCarryOverYesterdayTasks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-800/60 rounded-xl transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Roll over {yesterdayIncompleteCount} incomplete from yesterday</span>
                <ArrowRight className="w-3 h-3 ml-0.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right side: Circular progress gauge */}
        <div className="flex items-center justify-center shrink-0">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {/* Background ring */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="text-zinc-100 dark:text-zinc-800/80 stroke-current"
                strokeWidth="7"
                fill="transparent"
              />
              {/* Animated Progress ring */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke={accentColor}
                strokeWidth="7"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-700 ease-out"
              />
            </svg>

            {/* Inner text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tabular-nums tracking-tight font-sans">
                {percent}%
              </span>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-zinc-400 dark:text-zinc-500">
                Score
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
