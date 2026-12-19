import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Sun,
  Moon,
  Calendar as CalendarIcon,
  Database,
  Sparkles,
  Zap,
  Heart,
  Target as TargetIcon,
  ArrowRight,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Plus,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Check,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
  X,
  Save,
  Search,
  SlidersHorizontal,
  CheckCheck,
  Inbox,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  AlertCircle,
  AlignLeft,
  Flag,
} from 'lucide-react';

/* ==========================================================================
   1. TYPES & DATA CONTRACTS
   ========================================================================== */

export type Priority = 'high' | 'medium' | 'low';
export type FilterType = 'all' | 'pending' | 'completed' | 'high';
export type SortType = 'custom' | 'priority' | 'time';
export type ThemeMode = 'dark' | 'light';
export type GenderMode = 'boy' | 'girl';
export type TimerMode = 'focus' | 'shortBreak' | 'longBreak' | 'stopwatch';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface Target {
  id: string;
  title: string;
  note?: string;
  completed: boolean;
  completedAt?: string;
  date: string; // YYYY-MM-DD
  priority: Priority;
  order: number;
  timeSpentSeconds?: number;
  timerSessions?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TimerSettings {
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  tickSoundEnabled: boolean;
  autoLogTimeToTarget: boolean;
}

/* ==========================================================================
   2. DATE UTILITIES
   ========================================================================== */

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function shiftDate(dateKey: string, daysOffset: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + daysOffset);
  return formatDateKey(date);
}

export function getRelativeDateLabel(dateKey: string): string | null {
  const today = getTodayKey();
  if (dateKey === today) return 'Today';
  if (dateKey === shiftDate(today, -1)) return 'Yesterday';
  if (dateKey === shiftDate(today, 1)) return 'Tomorrow';
  return null;
}

export function formatFullDate(dateKey: string): {
  relative: string | null;
  dayOfWeek: string;
  formattedDate: string;
} {
  const date = parseDateKey(dateKey);
  return {
    relative: getRelativeDateLabel(dateKey),
    dayOfWeek: date.toLocaleDateString('en-US', { weekday: 'long' }),
    formattedDate: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

export function getWeekDays(centerDateKey: string, totalDays = 7) {
  const today = getTodayKey();
  const centerDate = parseDateKey(centerDateKey);
  const offset = Math.floor(totalDays / 2);
  const result = [];

  for (let i = -offset; i <= offset; i++) {
    const d = new Date(centerDate);
    d.setDate(d.getDate() + i);
    const key = formatDateKey(d);
    result.push({
      dateKey: key,
      dayShort: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
      dayNumber: d.getDate(),
      isToday: key === today,
      isSelected: key === centerDateKey,
    });
  }
  return result;
}

/* ==========================================================================
   3. WEB AUDIO SYNTHESIZER (ZERO EXTERNAL ASSETS)
   ========================================================================== */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function playTimerCompletionChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 harmonic triad

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.12);

    const startTime = now + idx * 0.12;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.2, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + 1.25);
  });
}

export function playSoftTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(200, now + 0.03);

  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.035);
}

/* ==========================================================================
   4. LOCAL PERSISTENCE HELPERS
   ========================================================================== */

const STORAGE_KEY = 'rishitrack_targets_v1';
const THEME_KEY = 'rishitrack_theme_v1';
const GENDER_KEY = 'rishitrack_gender_v1';
const TIMER_SETTINGS_KEY = 'rishitrack_timer_settings_v1';

export function getInitialTargets(): Target[] {
  const today = getTodayKey();
  const yesterday = shiftDate(today, -1);
  const tomorrow = shiftDate(today, 1);

  return [
    {
      id: 'target-1',
      title: 'Review quarterly goals & key metrics',
      note: 'Focus on core product milestones and user retention numbers',
      completed: true,
      completedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      date: today,
      priority: 'high',
      order: 1,
      timeSpentSeconds: 1500,
      timerSessions: 1,
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: 'target-2',
      title: 'Finalize Rishitrack design polish & transitions',
      note: 'Ensure light/dark mode contrast meets zero-slop guidelines and timer integration is seamless',
      completed: false,
      date: today,
      priority: 'high',
      order: 2,
      timeSpentSeconds: 1800,
      timerSessions: 1,
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
    {
      id: 'target-3',
      title: '30-minute deep workout / cardio session',
      note: 'Zone 2 running or kettlebell circuits',
      completed: true,
      completedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
      date: today,
      priority: 'medium',
      order: 3,
      timeSpentSeconds: 1800,
      timerSessions: 1,
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    },
    {
      id: 'target-4',
      title: 'Read 20 pages of architecture case studies',
      note: 'Focus on distributed caching and UI state orchestration',
      completed: false,
      date: today,
      priority: 'low',
      order: 4,
      timeSpentSeconds: 0,
      timerSessions: 0,
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'target-y1',
      title: 'Prepare product launch roadmap',
      note: 'Shared initial draft with engineering leads',
      completed: true,
      completedAt: new Date(Date.now() - 86400000).toISOString(),
      date: yesterday,
      priority: 'high',
      order: 1,
      timeSpentSeconds: 3000,
      timerSessions: 2,
      createdAt: new Date(Date.now() - 86400000 * 1.2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'target-t1',
      title: 'Client architecture presentation',
      note: 'Walk through live environment demo and performance benchmarks',
      completed: false,
      date: tomorrow,
      priority: 'high',
      order: 1,
      timeSpentSeconds: 0,
      timerSessions: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function loadSavedTargets(): Target[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialTargets();
      saveTargets(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getInitialTargets();
  } catch {
    return getInitialTargets();
  }
}

export function saveTargets(targets: Target[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(targets));
  } catch (err) {
    console.error('Failed to save targets', err);
  }
}

export function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveSavedTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (err) {
    console.error('Failed to save theme', err);
  }
}

export function loadSavedGender(): GenderMode {
  try {
    const saved = localStorage.getItem(GENDER_KEY);
    return saved === 'boy' || saved === 'girl' ? saved : 'boy';
  } catch {
    return 'boy';
  }
}

export function saveSavedGender(gender: GenderMode): void {
  try {
    localStorage.setItem(GENDER_KEY, gender);
  } catch (err) {
    console.error('Failed to save gender', err);
  }
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  focusDurationMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  soundEnabled: true,
  tickSoundEnabled: false,
  autoLogTimeToTarget: true,
};

export function loadSavedTimerSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(TIMER_SETTINGS_KEY);
    if (!raw) return DEFAULT_TIMER_SETTINGS;
    return { ...DEFAULT_TIMER_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_TIMER_SETTINGS;
  }
}

export function saveSavedTimerSettings(settings: TimerSettings): void {
  try {
    localStorage.setItem(TIMER_SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save timer settings', err);
  }
}

/* ==========================================================================
   5. HEADER COMPONENT
   ========================================================================== */

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  gender: GenderMode;
  onToggleGender: (mode: GenderMode) => void;
  onOpenDataModal: () => void;
  onJumpToToday: () => void;
  isToday: boolean;
  activeDateKey: string;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  gender,
  onToggleGender,
  onOpenDataModal,
  onJumpToToday,
  isToday,
}) => {
  const isGirl = gender === 'girl';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`w-9 h-9 rounded-xl p-[1.5px] shadow-sm transition-all duration-300 ${
              isGirl
                ? 'bg-gradient-to-tr from-rose-500 via-pink-400 to-amber-300'
                : 'bg-gradient-to-tr from-sky-600 via-cyan-400 to-emerald-400'
            }`}
          >
            <div className="w-full h-full bg-zinc-950 rounded-[10px] flex items-center justify-center transition-colors">
              <span
                className={`font-extrabold text-sm tracking-tighter ${
                  isGirl ? 'text-rose-400' : 'text-cyan-400'
                }`}
              >
                RT
              </span>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 font-sans">
              Rishitrack
            </span>
          </div>
        </div>

        {/* Zone 2: Navigation & Quick Status */}
        <div className="hidden sm:flex items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <button
            onClick={onJumpToToday}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isToday
                ? 'bg-zinc-100 dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700 font-semibold shadow-2xs'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100/70 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
            title="Jump to current date"
          >
            <CalendarIcon className={`w-3.5 h-3.5 ${isGirl ? 'text-rose-500' : 'text-sky-500'}`} />
            <span>Today</span>
          </button>
        </div>

        {/* Zone 3: Controls (Gender Switcher + Theme Switch + Data) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Gender Display Mode Switcher */}
          <div
            className="flex items-center p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80"
            role="group"
            aria-label="Gender display mode"
          >
            <button
              type="button"
              onClick={() => onToggleGender('boy')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                gender === 'boy'
                  ? 'bg-white dark:bg-zinc-800 text-sky-600 dark:text-sky-400 shadow-2xs font-bold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
              title="Boy mode: High-precision obsidian & cyan focus theme"
            >
              <Zap className="w-3 h-3" />
              <span className="hidden xs:inline">Boy</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleGender('girl')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                gender === 'girl'
                  ? 'bg-white dark:bg-zinc-800 text-rose-500 dark:text-rose-400 shadow-2xs font-bold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
              title="Girl mode: Chic rose-gold & radiant blush theme"
            >
              <Heart className="w-3 h-3" />
              <span className="hidden xs:inline">Girl</span>
            </button>
          </div>

          {/* Theme Switcher: Dark / Light */}
          <button
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700/60 transition-all cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-700 transition-transform hover:-rotate-12" />
            )}
          </button>

          {/* Storage modal button */}
          <button
            onClick={onOpenDataModal}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
            title="Backup & Restore data"
          >
            <Database className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            <span className="hidden md:inline">Storage</span>
          </button>
        </div>
      </div>
    </header>
  );
};

/* ==========================================================================
   6. DATE NAVIGATOR COMPONENT
   ========================================================================== */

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

  const handlePrevDay = () => onSelectDate(shiftDate(currentDateKey, -1));
  const handleNextDay = () => onSelectDate(shiftDate(currentDateKey, 1));

  const selectedRingClass = isGirl ? 'ring-2 ring-rose-500/70' : 'ring-2 ring-sky-500/70';
  const relativeBadgeClass = isGirl ? 'text-rose-500 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400';
  const todayButtonClass = isGirl
    ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-800/60'
    : 'text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 border-sky-200 dark:border-sky-800/60';

  return (
    <div className="w-full bg-white dark:bg-zinc-900/90 border border-zinc-200/90 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-xs transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl">
            <button
              onClick={handlePrevDay}
              aria-label="Previous day"
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-700/80 transition-all cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextDay}
              aria-label="Next day"
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-700/80 transition-all cursor-pointer"
              title="Next Day"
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
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">{formattedDate}</p>
          </div>
        </div>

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
                if (e.target.value) onSelectDate(e.target.value);
              }}
              className="sr-only"
              aria-label="Pick date"
            />
          </div>
        </div>
      </div>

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

/* ==========================================================================
   7. DAILY PROGRESS CARD
   ========================================================================== */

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

  const totalTimeSeconds = targets.reduce((sum, t) => sum + (t.timeSpentSeconds || 0), 0);
  const totalFocusedMinutes = Math.floor(totalTimeSeconds / 60);

  const isToday = currentDateKey === getTodayKey();
  const isGirl = gender === 'girl';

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
      <div className={`absolute -top-12 -right-12 w-48 h-48 ${glowColorClass} rounded-full blur-3xl pointer-events-none transition-colors duration-500`} />

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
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

        <div className="flex items-center justify-center shrink-0">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="text-zinc-100 dark:text-zinc-800/80 stroke-current"
                strokeWidth="7"
                fill="transparent"
              />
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

/* ==========================================================================
   8. ADVANCED TIMER COMPONENT
   ========================================================================== */

interface AdvancedTimerProps {
  targets: Target[];
  activeTargetId: string | null;
  onSelectTarget: (id: string | null) => void;
  onLogTimeToTarget: (id: string, elapsedSeconds: number) => void;
  onMarkTargetComplete: (id: string) => void;
  gender: GenderMode;
  timerSettings: TimerSettings;
  onUpdateTimerSettings: (newSettings: TimerSettings) => void;
}

export const AdvancedTimer: React.FC<AdvancedTimerProps> = ({
  targets,
  activeTargetId,
  onSelectTarget,
  onLogTimeToTarget,
  onMarkTargetComplete,
  gender,
  timerSettings,
  onUpdateTimerSettings,
}) => {
  const [timerMode, setTimerMode] = useState<TimerMode>('focus');
  const [status, setStatus] = useState<TimerStatus>('idle');
  const [isMinimized, setIsMinimized] = useState(false);

  const [customFocusMinutes, setCustomFocusMinutes] = useState(timerSettings.focusDurationMinutes);
  const [totalSecondsForMode, setTotalSecondsForMode] = useState(timerSettings.focusDurationMinutes * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(timerSettings.focusDurationMinutes * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);

  const uncommittedTargetSecondsRef = useRef(0);
  const lastActiveTargetIdRef = useRef<string | null>(activeTargetId);

  useEffect(() => {
    lastActiveTargetIdRef.current = activeTargetId;
  }, [activeTargetId]);

  const activeTarget = targets.find((t) => t.id === activeTargetId);

  const applyModeDuration = useCallback(
    (mode: TimerMode, customMins?: number) => {
      let targetMins = 25;
      if (mode === 'focus') {
        targetMins = customMins ?? customFocusMinutes;
      } else if (mode === 'shortBreak') {
        targetMins = timerSettings.shortBreakMinutes;
      } else if (mode === 'longBreak') {
        targetMins = timerSettings.longBreakMinutes;
      } else if (mode === 'stopwatch') {
        targetMins = 0;
      }

      const totalSec = targetMins * 60;
      setTotalSecondsForMode(totalSec);
      setRemainingSeconds(totalSec);
    },
    [customFocusMinutes, timerSettings.shortBreakMinutes, timerSettings.longBreakMinutes]
  );

  const handleSwitchMode = (newMode: TimerMode) => {
    if (uncommittedTargetSecondsRef.current > 0 && activeTargetId) {
      onLogTimeToTarget(activeTargetId, uncommittedTargetSecondsRef.current);
      uncommittedTargetSecondsRef.current = 0;
    }
    setStatus('idle');
    setTimerMode(newMode);
    if (newMode === 'stopwatch') {
      setStopwatchSeconds(0);
    } else {
      applyModeDuration(newMode);
    }
  };

  useEffect(() => {
    if (status !== 'running') return;

    const intervalId = window.setInterval(() => {
      if (timerMode === 'stopwatch') {
        setStopwatchSeconds((prev) => {
          const next = prev + 1;
          uncommittedTargetSecondsRef.current += 1;
          if (uncommittedTargetSecondsRef.current >= 15 && lastActiveTargetIdRef.current) {
            onLogTimeToTarget(lastActiveTargetIdRef.current, uncommittedTargetSecondsRef.current);
            uncommittedTargetSecondsRef.current = 0;
          }
          return next;
        });
      } else {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            setStatus('idle');
            uncommittedTargetSecondsRef.current += 1;

            if (lastActiveTargetIdRef.current && timerMode === 'focus') {
              onLogTimeToTarget(lastActiveTargetIdRef.current, uncommittedTargetSecondsRef.current);
              uncommittedTargetSecondsRef.current = 0;
            }

            if (timerSettings.soundEnabled) {
              playTimerCompletionChime();
            }

            return 0;
          }

          uncommittedTargetSecondsRef.current += 1;
          if (uncommittedTargetSecondsRef.current >= 15 && lastActiveTargetIdRef.current && timerMode === 'focus') {
            onLogTimeToTarget(lastActiveTargetIdRef.current, uncommittedTargetSecondsRef.current);
            uncommittedTargetSecondsRef.current = 0;
          }

          if (timerSettings.tickSoundEnabled && prev <= 10) {
            playSoftTick();
          }

          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [status, timerMode, onLogTimeToTarget, timerSettings.soundEnabled, timerSettings.tickSoundEnabled]);

  const commitAccumulatedTime = useCallback(() => {
    if (uncommittedTargetSecondsRef.current > 0 && activeTargetId) {
      onLogTimeToTarget(activeTargetId, uncommittedTargetSecondsRef.current);
      uncommittedTargetSecondsRef.current = 0;
    }
  }, [activeTargetId, onLogTimeToTarget]);

  const handleTogglePlay = () => {
    if (status === 'running') {
      setStatus('paused');
      commitAccumulatedTime();
    } else {
      if (timerMode !== 'stopwatch' && remainingSeconds === 0) {
        setRemainingSeconds(totalSecondsForMode);
      }
      setStatus('running');
    }
  };

  const handleReset = () => {
    commitAccumulatedTime();
    setStatus('idle');
    if (timerMode === 'stopwatch') {
      setStopwatchSeconds(0);
    } else {
      setRemainingSeconds(totalSecondsForMode);
    }
  };

  const handleAddMinutes = (mins: number) => {
    if (timerMode === 'stopwatch') return;
    setRemainingSeconds((prev) => prev + mins * 60);
    setTotalSecondsForMode((prev) => prev + mins * 60);
  };

  const handleSetPresetFocus = (mins: number) => {
    setCustomFocusMinutes(mins);
    if (timerMode === 'focus') {
      commitAccumulatedTime();
      setStatus('idle');
      applyModeDuration('focus', mins);
    }
  };

  const formatTime = (secs: number) => {
    const hours = Math.floor(secs / 3600);
    const minutes = Math.floor((secs % 3600) / 60);
    const seconds = secs % 60;
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const displayTime = timerMode === 'stopwatch' ? formatTime(stopwatchSeconds) : formatTime(remainingSeconds);

  let progressPercent = 0;
  if (timerMode === 'stopwatch') {
    progressPercent = ((stopwatchSeconds % 3600) / 3600) * 100;
  } else if (totalSecondsForMode > 0) {
    progressPercent = Math.max(0, Math.min(100, ((totalSecondsForMode - remainingSeconds) / totalSecondsForMode) * 100));
  }

  const dialRadius = 54;
  const dialCircumference = 2 * Math.PI * dialRadius;
  const strokeDashoffset = dialCircumference - (progressPercent / 100) * dialCircumference;

  const isGirl = gender === 'girl';
  const accentColorClass = isGirl ? 'text-rose-500 dark:text-rose-400' : 'text-sky-500 dark:text-cyan-400';
  const buttonPrimaryClass = isGirl
    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/20 shadow-md'
    : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-500/20 shadow-md';
  const dialStrokeColor = isGirl ? '#f43f5e' : '#0284c7';
  const glowBgClass = isGirl
    ? 'from-rose-500/10 via-pink-500/5 to-transparent'
    : 'from-sky-500/10 via-cyan-500/5 to-transparent';
  const borderRingClass = isGirl ? 'focus:ring-rose-400/40' : 'focus:ring-sky-400/40';

  const activeTargetSpentMinutes = activeTarget?.timeSpentSeconds ? Math.floor(activeTarget.timeSpentSeconds / 60) : 0;

  if (isMinimized) {
    return (
      <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/95 p-3 sm:px-4 shadow-sm transition-all flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${buttonPrimaryClass}`}
            aria-label={status === 'running' ? 'Pause timer' : 'Start timer'}
          >
            {status === 'running' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50 tracking-tight">
                {displayTime}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                {timerMode === 'focus' ? 'Focus' : timerMode === 'shortBreak' ? 'Break' : timerMode}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[200px] sm:max-w-md">
              {activeTarget ? activeTarget.title : 'No target selected'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Expand timer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-zinc-200/90 dark:border-zinc-800/80 bg-gradient-to-b from-white via-zinc-50/60 to-white dark:from-zinc-900 dark:via-zinc-900/90 dark:to-zinc-950 p-5 sm:p-6 shadow-sm transition-all">
      <div className={`absolute top-0 right-0 w-80 h-80 bg-gradient-to-br ${glowBgClass} rounded-full blur-3xl pointer-events-none -mr-20 -mt-20`} />

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-zinc-100 dark:border-zinc-800/70">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-xl ${isGirl ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500' : 'bg-sky-50 dark:bg-sky-950/40 text-sky-500'}`}>
              <Clock className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100 font-sans">
              ADVANCED FOCUS TIMER
            </h3>
          </div>

          <div className="flex items-center gap-1 sm:hidden">
            <button
              type="button"
              onClick={() => onUpdateTimerSettings({ ...timerSettings, soundEnabled: !timerSettings.soundEnabled })}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              title={timerSettings.soundEnabled ? 'Chime sound enabled' : 'Chime sound muted'}
            >
              {timerSettings.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-500" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              title="Minimize timer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-800/80 rounded-xl overflow-x-auto text-xs font-medium">
            <button
              type="button"
              onClick={() => handleSwitchMode('focus')}
              className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                timerMode === 'focus'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Focus ({customFocusMinutes}m)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('shortBreak')}
              className={`px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                timerMode === 'shortBreak'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Break (5m)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('longBreak')}
              className={`px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                timerMode === 'longBreak'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Rest (15m)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('stopwatch')}
              className={`px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                timerMode === 'stopwatch'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Stopwatch
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateTimerSettings({ ...timerSettings, soundEnabled: !timerSettings.soundEnabled })}
              className="p-1.5 rounded-xl text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title={timerSettings.soundEnabled ? 'Chime sound enabled' : 'Chime sound muted'}
            >
              {timerSettings.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="p-1.5 rounded-xl text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Minimize timer"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative pt-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/60 rounded-2xl p-3 sm:px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <TargetIcon className={`w-4 h-4 shrink-0 ${accentColorClass}`} />
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">
                Linked Target:
              </span>
              <select
                value={activeTargetId || ''}
                onChange={(e) => {
                  commitAccumulatedTime();
                  onSelectTarget(e.target.value || null);
                }}
                className={`bg-transparent text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-hidden cursor-pointer max-w-[240px] sm:max-w-xs truncate ${borderRingClass}`}
              >
                <option value="" className="dark:bg-zinc-900">
                  -- Select target to log focus time --
                </option>
                {targets.map((t) => (
                  <option key={t.id} value={t.id} className="dark:bg-zinc-900">
                    {t.completed ? '✓ ' : ''}{t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeTarget && (
            <div className="flex items-center gap-3 shrink-0 self-end sm:self-center text-xs">
              <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                Logged: <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">{activeTargetSpentMinutes}m</strong>
              </span>

              {!activeTarget.completed ? (
                <button
                  type="button"
                  onClick={() => onMarkTargetComplete(activeTarget.id)}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Mark Done</span>
                </button>
              ) : (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Done ✓
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="relative py-6 flex flex-col sm:flex-row items-center justify-around gap-6">
        <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center shrink-0">
          <svg className="w-full h-full transform -rotate-90 drop-shadow-xs" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={dialRadius}
              className="text-zinc-100 dark:text-zinc-800/80 stroke-current"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="60"
              cy="60"
              r={dialRadius}
              stroke={dialStrokeColor}
              strokeWidth="6"
              strokeDasharray={dialCircumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-700 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
              {displayTime}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mt-0.5">
              {status === 'running' ? (
                <span className="inline-flex items-center gap-1 text-emerald-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              ) : status === 'paused' ? (
                'Paused'
              ) : (
                'Ready'
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-start gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold tracking-wide transition-all duration-200 active:scale-95 cursor-pointer ${buttonPrimaryClass}`}
            >
              {status === 'running' ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 ml-0.5" />
                  <span>{status === 'paused' ? 'Resume' : 'Start Focus'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="p-3 rounded-2xl text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white bg-zinc-100 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:hover:bg-zinc-700/80 border border-zinc-200/80 dark:border-zinc-700/60 transition-all cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {timerMode !== 'stopwatch' && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">Extend:</span>
              <button
                type="button"
                onClick={() => handleAddMinutes(1)}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors font-mono cursor-pointer"
              >
                +1m
              </button>
              <button
                type="button"
                onClick={() => handleAddMinutes(5)}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors font-mono cursor-pointer"
              >
                +5m
              </button>

              <span className="text-zinc-300 dark:text-zinc-700">·</span>

              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">Presets:</span>
              {[15, 25, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSetPresetFocus(mins)}
                  className={`px-2 py-0.5 rounded-md font-mono text-[11px] transition-colors cursor-pointer ${
                    customFocusMinutes === mins && timerMode === 'focus'
                      ? 'bg-zinc-800 dark:bg-zinc-200 text-white dark:text-zinc-900 font-bold'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   9. TARGET FORM COMPONENT
   ========================================================================== */

interface TargetFormProps {
  onAddTarget: (title: string, note?: string, priority?: Priority) => void;
  activeDateKey: string;
  gender: GenderMode;
}

export const TargetForm: React.FC<TargetFormProps> = ({ onAddTarget, gender }) => {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isGirl = gender === 'girl';

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) return;

    onAddTarget(title.trim(), note.trim() || undefined, priority);
    setTitle('');
    setNote('');
    setShowNoteInput(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const buttonClass = isGirl
    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/20 shadow-md'
    : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-500/20 shadow-md';

  const focusBorderClass = isGirl
    ? 'border-rose-400/80 ring-2 ring-rose-400/20'
    : 'border-sky-400/80 ring-2 ring-sky-400/20';

  const iconClass = isGirl ? 'text-rose-500' : 'text-sky-500';

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative rounded-2xl border transition-all duration-200 bg-white dark:bg-zinc-900/90 ${
        isFocused || showNoteInput
          ? `${focusBorderClass} shadow-md`
          : 'border-zinc-200/90 dark:border-zinc-800/80 shadow-2xs hover:border-zinc-300 dark:hover:border-zinc-700/80'
      }`}
    >
      <div className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="pl-1">
            <Plus className={`w-5 h-5 ${iconClass}`} />
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder="Set a new daily target... (Press Enter to add)"
            className="flex-1 bg-transparent text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden"
          />

          <button
            type="button"
            onClick={() => setShowNoteInput(!showNoteInput)}
            className={`p-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showNoteInput || note
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                : 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
            title="Add note or context"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
        </div>

        {showNoteInput && (
          <div className="pt-2 pl-9">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add optional notes, criteria, or context for this target..."
              rows={2}
              className="w-full bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-600 resize-none transition-colors"
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 pl-1 border-t border-zinc-100 dark:border-zinc-800/60">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
              <Flag className="w-3.5 h-3.5" />
              Priority:
            </span>
            <div className="inline-flex items-center p-0.5 bg-zinc-100 dark:bg-zinc-800/90 rounded-lg">
              <button
                type="button"
                onClick={() => setPriority('high')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  priority === 'high'
                    ? 'bg-white dark:bg-zinc-700 text-amber-600 dark:text-amber-400 shadow-2xs font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                High
              </button>
              <button
                type="button"
                onClick={() => setPriority('medium')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  priority === 'medium'
                    ? 'bg-white dark:bg-zinc-700 text-sky-600 dark:text-sky-400 shadow-2xs font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Medium
              </button>
              <button
                type="button"
                onClick={() => setPriority('low')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  priority === 'low'
                    ? 'bg-white dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 shadow-2xs font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Low
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!title.trim()}
            className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap self-end sm:self-auto ${buttonClass}`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Target</span>
          </button>
        </div>
      </div>
    </form>
  );
};

/* ==========================================================================
   10. TARGET ITEM COMPONENT
   ========================================================================== */

interface TargetItemProps {
  target: Target;
  index: number;
  totalInList: number;
  gender: GenderMode;
  isTimerActiveOnThisTarget?: boolean;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Target>) => void;
  onMoveOrder: (id: string, direction: 'up' | 'down') => void;
  onMoveToDate: (id: string, targetDateKey: string) => void;
  onStartTimer: (id: string) => void;
}

export const TargetItem: React.FC<TargetItemProps> = ({
  target,
  index,
  totalInList,
  gender,
  isTimerActiveOnThisTarget,
  onToggleComplete,
  onDelete,
  onUpdate,
  onMoveOrder,
  onMoveToDate,
  onStartTimer,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(target.title);
  const [editNote, setEditNote] = useState(target.note || '');
  const [editPriority, setEditPriority] = useState<Priority>(target.priority);
  const [isExpanded, setIsExpanded] = useState(false);

  const isGirl = gender === 'girl';

  const handleSaveEdit = () => {
    if (!editTitle.trim()) return;
    onUpdate(target.id, {
      title: editTitle.trim(),
      note: editNote.trim() || undefined,
      priority: editPriority,
    });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditTitle(target.title);
    setEditNote(target.note || '');
    setEditPriority(target.priority);
    setIsEditing(false);
  };

  const tomorrowKey = shiftDate(target.date, 1);

  const priorityMeta = {
    high: {
      label: 'High Priority',
      badgeClass: 'text-amber-600 dark:text-amber-400',
      dotClass: 'bg-amber-500',
    },
    medium: {
      label: 'Medium Priority',
      badgeClass: 'text-sky-600 dark:text-sky-400',
      dotClass: 'bg-sky-500',
    },
    low: {
      label: 'Low Priority',
      badgeClass: 'text-zinc-500 dark:text-zinc-400',
      dotClass: 'bg-zinc-400',
    },
  }[target.priority];

  const activeCheckboxClass = isGirl
    ? 'bg-rose-500 border-rose-500 text-white shadow-2xs ring-2 ring-rose-500/20'
    : 'bg-emerald-500 border-emerald-500 text-white shadow-2xs ring-2 ring-emerald-500/20';

  const hoverCheckboxClass = isGirl
    ? 'hover:border-rose-500 dark:hover:border-rose-400 hover:text-rose-500/40'
    : 'hover:border-emerald-500 dark:hover:border-emerald-400 hover:text-emerald-500/40';

  const formatTimeSpent = (secs?: number) => {
    if (!secs || secs < 60) return null;
    const hours = Math.floor(secs / 3600);
    const minutes = Math.floor((secs % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m focused` : `${minutes}m focused`;
  };

  const timeSpentLabel = formatTimeSpent(target.timeSpentSeconds);

  if (isEditing) {
    return (
      <div className={`p-4 rounded-2xl bg-white dark:bg-zinc-900 border ${isGirl ? 'border-rose-400/70' : 'border-sky-400/70'} shadow-md space-y-3 transition-all`}>
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            Edit Target
          </label>
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className={`w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 font-medium focus:outline-hidden ${isGirl ? 'focus:border-rose-500' : 'focus:border-sky-500'}`}
            placeholder="Target title"
            autoFocus
          />
        </div>

        <div>
          <textarea
            value={editNote}
            onChange={(e) => setEditNote(e.target.value)}
            rows={2}
            className={`w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-hidden ${isGirl ? 'focus:border-rose-500' : 'focus:border-sky-500'} resize-none`}
            placeholder="Optional context, links, or notes..."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 p-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
            {(['high', 'medium', 'low'] as Priority[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setEditPriority(p)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-all cursor-pointer ${
                  editPriority === p
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-2xs font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCancelEdit}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
            <button
              onClick={handleSaveEdit}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors shadow-2xs cursor-pointer flex items-center gap-1 ${
                isGirl ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-600 hover:bg-sky-500'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group relative rounded-2xl border transition-all duration-200 ${
        target.completed
          ? 'bg-zinc-50/70 dark:bg-zinc-900/40 border-zinc-200/60 dark:border-zinc-800/50'
          : isTimerActiveOnThisTarget
          ? isGirl
            ? 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-400/80 dark:border-rose-600/70 shadow-sm ring-1 ring-rose-400/30'
            : 'bg-sky-50/30 dark:bg-sky-950/20 border-sky-400/80 dark:border-sky-600/70 shadow-sm ring-1 ring-sky-400/30'
          : 'bg-white dark:bg-zinc-900/90 border-zinc-200/90 dark:border-zinc-800/80 shadow-2xs hover:shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      <div className="p-3.5 sm:p-4 flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleComplete(target.id)}
          aria-label={target.completed ? 'Mark target incomplete' : 'Mark target completed'}
          className={`shrink-0 mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center transition-all duration-200 cursor-pointer ${
            target.completed
              ? activeCheckboxClass
              : `border-zinc-300 dark:border-zinc-600 text-transparent ${hoverCheckboxClass}`
          }`}
          title={target.completed ? 'Completed' : 'Click to complete'}
        >
          <Check className={`w-3.5 h-3.5 stroke-[3] transition-transform ${target.completed ? 'scale-100' : 'scale-75'}`} />
        </button>

        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3
              onClick={() => onToggleComplete(target.id)}
              className={`text-sm sm:text-base font-semibold transition-all cursor-pointer select-none leading-snug break-words ${
                target.completed
                  ? 'line-through text-zinc-400 dark:text-zinc-500'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {target.title}
            </h3>
          </div>

          {target.note && (
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-normal">
              {target.note.length > 120 && !isExpanded ? (
                <div>
                  <p className="line-clamp-2">{target.note}</p>
                  <button
                    onClick={() => setIsExpanded(true)}
                    className={`text-[11px] font-medium hover:underline mt-0.5 inline-flex items-center gap-0.5 cursor-pointer ${
                      isGirl ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400'
                    }`}
                  >
                    <span>More</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div>
                  <p className="whitespace-pre-line">{target.note}</p>
                  {target.note.length > 120 && (
                    <button
                      onClick={() => setIsExpanded(false)}
                      className={`text-[11px] font-medium hover:underline mt-0.5 inline-flex items-center gap-0.5 cursor-pointer ${
                        isGirl ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      <span>Less</span>
                      <ChevronUp className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className={`inline-flex items-center gap-1 font-medium ${priorityMeta.badgeClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dotClass}`} />
              <span>{priorityMeta.label}</span>
            </span>

            {timeSpentLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                  <Clock className="w-3 h-3 text-zinc-400" />
                  <span>{timeSpentLabel}</span>
                </span>
              </>
            )}

            {isTimerActiveOnThisTarget && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${isGirl ? 'text-rose-500' : 'text-sky-500'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isGirl ? 'bg-rose-500' : 'bg-sky-500'}`} />
                  <span>Active in Timer</span>
                </span>
              </>
            )}

            {target.completed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  Completed
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          {!target.completed && (
            <button
              type="button"
              onClick={() => onStartTimer(target.id)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isTimerActiveOnThisTarget
                  ? isGirl
                    ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/50'
                    : 'text-sky-500 bg-sky-50 dark:bg-sky-950/50'
                  : isGirl
                  ? 'text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  : 'text-zinc-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40'
              }`}
              title="Focus timer on this target"
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onMoveOrder(target.id, 'up')}
            disabled={index === 0}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            title="Move Up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onMoveOrder(target.id, 'down')}
            disabled={index === totalInList - 1}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            title="Move Down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onMoveToDate(target.id, tomorrowKey)}
            className="p-1 rounded-lg text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Move to tomorrow"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Edit target"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(target.id)}
            className="p-1 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Delete target"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   11. TARGET LIST COMPONENT
   ========================================================================== */

interface TargetListProps {
  targets: Target[];
  gender: GenderMode;
  activeTimerTargetId: string | null;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Target>) => void;
  onMoveOrder: (id: string, direction: 'up' | 'down') => void;
  onMoveToDate: (id: string, targetDateKey: string) => void;
  onMarkAllComplete: () => void;
  onClearCompleted: () => void;
  onStartTimer: (id: string) => void;
}

export const TargetList: React.FC<TargetListProps> = ({
  targets,
  gender,
  activeTimerTargetId,
  onToggleComplete,
  onDelete,
  onUpdate,
  onMoveOrder,
  onMoveToDate,
  onMarkAllComplete,
  onClearCompleted,
  onStartTimer,
}) => {
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortType>('custom');

  const pendingCount = targets.filter((t) => !t.completed).length;
  const completedCount = targets.filter((t) => t.completed).length;
  const highPriorityCount = targets.filter((t) => t.priority === 'high').length;

  const isGirl = gender === 'girl';

  const filteredAndSortedTargets = useMemo(() => {
    let result = [...targets];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) => t.title.toLowerCase().includes(q) || (t.note && t.note.toLowerCase().includes(q))
      );
    }

    if (filter === 'pending') {
      result = result.filter((t) => !t.completed);
    } else if (filter === 'completed') {
      result = result.filter((t) => t.completed);
    } else if (filter === 'high') {
      result = result.filter((t) => t.priority === 'high');
    }

    if (sortBy === 'priority') {
      const priorityWeights: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
      result.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return priorityWeights[b.priority] - priorityWeights[a.priority];
      });
    } else if (sortBy === 'time') {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      result.sort((a, b) => a.order - b.order);
    }

    return result;
  }, [targets, filter, searchQuery, sortBy]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            All <span className="tabular-nums text-zinc-400 dark:text-zinc-500">({targets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'pending'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            In Progress <span className="tabular-nums text-zinc-400 dark:text-zinc-500">({pendingCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('completed')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'completed'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-2xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Done <span className="tabular-nums text-zinc-400 dark:text-zinc-500">({completedCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('high')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'high'
                ? 'bg-white dark:bg-zinc-800 text-amber-600 dark:text-amber-400 shadow-2xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            High Priority <span className="tabular-nums text-zinc-400 dark:text-zinc-500">({highPriorityCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-44">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search targets..."
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/80 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/80 rounded-xl px-2 py-1">
            <SlidersHorizontal className="w-3 h-3 text-zinc-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortType)}
              className="bg-transparent text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-hidden cursor-pointer"
            >
              <option value="custom" className="dark:bg-zinc-900">Custom Order</option>
              <option value="priority" className="dark:bg-zinc-900">By Priority</option>
              <option value="time" className="dark:bg-zinc-900">Recently Added</option>
            </select>
          </div>
        </div>
      </div>

      {filteredAndSortedTargets.length > 0 ? (
        <div className="space-y-2.5">
          {filteredAndSortedTargets.map((target, idx) => (
            <TargetItem
              key={target.id}
              target={target}
              index={idx}
              totalInList={filteredAndSortedTargets.length}
              gender={gender}
              isTimerActiveOnThisTarget={activeTimerTargetId === target.id}
              onToggleComplete={onToggleComplete}
              onDelete={onDelete}
              onUpdate={onUpdate}
              onMoveOrder={onMoveOrder}
              onMoveToDate={onMoveToDate}
              onStartTimer={onStartTimer}
            />
          ))}
        </div>
      ) : (
        <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/20">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-zinc-100 dark:bg-zinc-800/70 flex items-center justify-center text-zinc-400 dark:text-zinc-500 mb-3">
            {filter === 'completed' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            ) : (
              <Inbox className="w-6 h-6" />
            )}
          </div>
          <h4 className="text-sm sm:text-base font-semibold text-zinc-800 dark:text-zinc-200">
            {searchQuery
              ? 'No targets match your search'
              : filter === 'completed'
              ? 'No targets marked as done yet'
              : filter === 'high'
              ? 'No high priority targets for this day'
              : 'No targets planned for this day'}
          </h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto mt-1">
            {searchQuery
              ? 'Try modifying your search term or clear the filter.'
              : 'Keep your day intentional. Add a target above to set your focus and build momentum.'}
          </p>
        </div>
      )}

      {targets.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-zinc-500 dark:text-zinc-400 border-t border-zinc-100 dark:border-zinc-800/60">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">{filteredAndSortedTargets.length}</strong> of{' '}
              <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">{targets.length}</strong> targets
            </span>
          </div>

          <div className="flex items-center gap-3">
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllComplete}
                className={`hover:underline transition-colors inline-flex items-center gap-1 cursor-pointer font-medium ${
                  isGirl ? 'text-rose-500 hover:text-rose-600' : 'text-sky-600 dark:text-sky-400 hover:text-sky-500'
                }`}
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all as done</span>
              </button>
            )}

            {completedCount > 0 && (
              <button
                type="button"
                onClick={onClearCompleted}
                className="hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                Clear completed
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   12. DATA MANAGEMENT MODAL
   ========================================================================== */

interface DataManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  allTargets: Target[];
  onImportTargets: (imported: Target[]) => void;
  onResetToDemo: () => void;
  onClearAll: () => void;
}

export const DataManagementModal: React.FC<DataManagementModalProps> = ({
  isOpen,
  onClose,
  allTargets,
  onImportTargets,
  onResetToDemo,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  if (!isOpen) return null;

  const totalCompleted = allTargets.filter((t) => t.completed).length;
  const distinctDays = new Set(allTargets.map((t) => t.date)).size;

  const handleExport = () => {
    try {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(allTargets, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `rishitrack_backup_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setFeedbackMessage({ text: 'Backup downloaded successfully.' });
      setTimeout(() => setFeedbackMessage(null), 3000);
    } catch {
      setFeedbackMessage({ text: 'Failed to export backup.', isError: true });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImportTargets(parsed);
          setFeedbackMessage({ text: `Successfully restored ${parsed.length} targets.` });
          setTimeout(() => {
            setFeedbackMessage(null);
            onClose();
          }, 1500);
        } else {
          setFeedbackMessage({ text: 'Invalid backup file format.', isError: true });
        }
      } catch {
        setFeedbackMessage({ text: 'Could not parse JSON file.', isError: true });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
              <Database className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50 font-sans">
                Data & Storage
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Saved securely in your browser's local storage
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80 text-center">
          <div>
            <span className="block text-lg font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {allTargets.length}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">All Targets</span>
          </div>
          <div>
            <span className="block text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {totalCompleted}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Completed</span>
          </div>
          <div>
            <span className="block text-lg font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {distinctDays}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Active Days</span>
          </div>
        </div>

        {feedbackMessage && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              feedbackMessage.isError
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
            }`}
          >
            {feedbackMessage.isError ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
        )}

        <div className="space-y-2">
          <button
            onClick={handleExport}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/60 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Download className="w-4 h-4 text-emerald-500" />
              <span>Download JSON Backup</span>
            </div>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Export file</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/60 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Upload className="w-4 h-4 text-sky-500" />
              <span>Restore from Backup</span>
            </div>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Upload JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            onClick={() => {
              if (window.confirm('Reset sample targets? This will reload the default set.')) {
                onResetToDemo();
                setFeedbackMessage({ text: 'Sample starter targets restored.' });
                setTimeout(() => {
                  setFeedbackMessage(null);
                  onClose();
                }, 1000);
              }
            }}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/60 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-amber-500" />
              <span>Reset Starter Demo Data</span>
            </div>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Defaults</span>
          </button>
        </div>

        <div className="pt-2 flex items-center justify-between text-xs text-zinc-400">
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete all targets? This cannot be undone.')) {
                onClearAll();
                onClose();
              }
            }}
            className="text-rose-500 hover:text-rose-600 transition-colors text-[11px] cursor-pointer"
          >
            Clear all data
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-xl text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   13. MAIN APPLICATION ROOT (RISHITRACK)
   ========================================================================== */

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(loadSavedTheme);
  const [gender, setGender] = useState<GenderMode>(loadSavedGender);
  const [currentDateKey, setCurrentDateKey] = useState<string>(getTodayKey);
  const [targets, setTargets] = useState<Target[]>(loadSavedTargets);
  const [activeTimerTargetId, setActiveTimerTargetId] = useState<string | null>(null);
  const [timerSettings, setTimerSettings] = useState<TimerSettings>(loadSavedTimerSettings);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);

  // Sync theme to <html> element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSavedTheme(theme);
  }, [theme]);

  // Sync gender to <html> element and storage
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-gender', gender);
    saveSavedGender(gender);
  }, [gender]);

  // Persist targets whenever updated
  useEffect(() => {
    saveTargets(targets);
  }, [targets]);

  const handleUpdateTimerSettings = useCallback((newSettings: TimerSettings) => {
    setTimerSettings(newSettings);
    saveSavedTimerSettings(newSettings);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleGender = useCallback((mode: GenderMode) => {
    setGender(mode);
  }, []);

  const todayKey = useMemo(() => getTodayKey(), []);
  const isToday = currentDateKey === todayKey;

  const currentDayTargets = useMemo(() => {
    return targets.filter((t) => t.date === currentDateKey);
  }, [targets, currentDateKey]);

  const yesterdayKey = useMemo(() => shiftDate(todayKey, -1), [todayKey]);
  const yesterdayIncompleteTargets = useMemo(() => {
    return targets.filter((t) => t.date === yesterdayKey && !t.completed);
  }, [targets, yesterdayKey]);

  const handleAddTarget = useCallback(
    (title: string, note?: string, priority: Priority = 'medium') => {
      const newTarget: Target = {
        id: `target-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title,
        note,
        completed: false,
        date: currentDateKey,
        priority,
        order: currentDayTargets.length + 1,
        timeSpentSeconds: 0,
        timerSessions: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setTargets((prev) => [...prev, newTarget]);
    },
    [currentDateKey, currentDayTargets.length]
  );

  const handleToggleComplete = useCallback((id: string) => {
    setTargets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const willComplete = !t.completed;
        return {
          ...t,
          completed: willComplete,
          completedAt: willComplete ? new Date().toISOString() : undefined,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const handleDelete = useCallback((id: string) => {
    setTargets((prev) => prev.filter((t) => t.id !== id));
    setActiveTimerTargetId((prev) => (prev === id ? null : prev));
  }, []);

  const handleUpdate = useCallback((id: string, updates: Partial<Target>) => {
    setTargets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t))
    );
  }, []);

  const handleMoveOrder = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const dayList = [...currentDayTargets].sort((a, b) => a.order - b.order);
      const currentIndex = dayList.findIndex((t) => t.id === id);
      if (currentIndex === -1) return;

      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= dayList.length) return;

      const currentItem = dayList[currentIndex];
      const otherItem = dayList[targetIndex];

      const newOrderCurrent = otherItem.order;
      const newOrderOther = currentItem.order;

      setTargets((prev) =>
        prev.map((t) => {
          if (t.id === currentItem.id) return { ...t, order: newOrderCurrent };
          if (t.id === otherItem.id) return { ...t, order: newOrderOther };
          return t;
        })
      );
    },
    [currentDayTargets]
  );

  const handleMoveToDate = useCallback((id: string, targetDateKey: string) => {
    setTargets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, date: targetDateKey, updatedAt: new Date().toISOString() } : t))
    );
  }, []);

  const handleCarryOverYesterdayTasks = useCallback(() => {
    if (yesterdayIncompleteTargets.length === 0) return;

    setTargets((prev) =>
      prev.map((t) => {
        if (t.date === yesterdayKey && !t.completed) {
          return {
            ...t,
            date: todayKey,
            updatedAt: new Date().toISOString(),
          };
        }
        return t;
      })
    );
  }, [yesterdayIncompleteTargets, yesterdayKey, todayKey]);

  const handleMarkAllComplete = useCallback(() => {
    setTargets((prev) =>
      prev.map((t) => {
        if (t.date === currentDateKey && !t.completed) {
          return {
            ...t,
            completed: true,
            completedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }
        return t;
      })
    );
  }, [currentDateKey]);

  const handleClearCompleted = useCallback(() => {
    setTargets((prev) => prev.filter((t) => !(t.date === currentDateKey && t.completed)));
  }, [currentDateKey]);

  const handleLogTimeToTarget = useCallback((targetId: string, elapsedSeconds: number) => {
    if (elapsedSeconds <= 0) return;
    setTargets((prev) =>
      prev.map((t) => {
        if (t.id !== targetId) return t;
        const currentSpent = t.timeSpentSeconds || 0;
        return {
          ...t,
          timeSpentSeconds: currentSpent + elapsedSeconds,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const handleStartTimerOnTarget = useCallback((targetId: string) => {
    setActiveTimerTargetId(targetId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleImportTargets = useCallback((imported: Target[]) => {
    setTargets(imported);
    saveTargets(imported);
  }, []);

  const handleResetToDemo = useCallback(() => {
    const initial = getInitialTargets();
    setTargets(initial);
    saveTargets(initial);
  }, []);

  const handleClearAll = useCallback(() => {
    setTargets([]);
    saveTargets([]);
    setActiveTimerTargetId(null);
  }, []);

  return (
    <div
      data-gender={gender}
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
        gender === 'girl'
          ? 'bg-rose-50/20 dark:bg-[#0c0a0e] text-zinc-900 dark:text-zinc-100'
          : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100'
      }`}
    >
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        gender={gender}
        onToggleGender={toggleGender}
        onOpenDataModal={() => setIsDataModalOpen(true)}
        onJumpToToday={() => setCurrentDateKey(todayKey)}
        isToday={isToday}
        activeDateKey={currentDateKey}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <DateNavigator
          currentDateKey={currentDateKey}
          onSelectDate={setCurrentDateKey}
          allTargets={targets}
          gender={gender}
        />

        <DailyProgressCard
          currentDateKey={currentDateKey}
          targets={currentDayTargets}
          allTargets={targets}
          onCarryOverYesterdayTasks={handleCarryOverYesterdayTasks}
          yesterdayIncompleteCount={yesterdayIncompleteTargets.length}
          gender={gender}
        />

        <section aria-label="Advanced focus timer">
          <AdvancedTimer
            targets={currentDayTargets}
            activeTargetId={activeTimerTargetId}
            onSelectTarget={setActiveTimerTargetId}
            onLogTimeToTarget={handleLogTimeToTarget}
            onMarkTargetComplete={handleToggleComplete}
            gender={gender}
            timerSettings={timerSettings}
            onUpdateTimerSettings={handleUpdateTimerSettings}
          />
        </section>

        <section aria-label="Add new target">
          <TargetForm
            onAddTarget={handleAddTarget}
            activeDateKey={currentDateKey}
            gender={gender}
          />
        </section>

        <section aria-label="Target list">
          <TargetList
            targets={currentDayTargets}
            gender={gender}
            activeTimerTargetId={activeTimerTargetId}
            onToggleComplete={handleToggleComplete}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            onMoveOrder={handleMoveOrder}
            onMoveToDate={handleMoveToDate}
            onMarkAllComplete={handleMarkAllComplete}
            onClearCompleted={handleClearCompleted}
            onStartTimer={handleStartTimerOnTarget}
          />
        </section>
      </main>

      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-6 mt-12 bg-white/40 dark:bg-zinc-950/40 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">Rishitrack</span>
            <span>· Daily targets & advanced focus manager</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Local session storage enabled</span>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => setIsDataModalOpen(true)}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Export / Import
            </button>
          </div>
        </div>
      </footer>

      <DataManagementModal
        isOpen={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        allTargets={targets}
        onImportTargets={handleImportTargets}
        onResetToDemo={handleResetToDemo}
        onClearAll={handleClearAll}
      />
    </div>
  );
};

export default App;
