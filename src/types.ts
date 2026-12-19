export type Priority = 'high' | 'medium' | 'low';

export type FilterType = 'all' | 'pending' | 'completed' | 'high';

export type SortType = 'custom' | 'priority' | 'time';

export type ThemeMode = 'dark' | 'light';

export type GenderMode = 'boy' | 'girl';

export interface Target {
  id: string;
  title: string;
  note?: string;
  completed: boolean;
  completedAt?: string;
  date: string; // YYYY-MM-DD
  priority: Priority;
  order: number;
  timeSpentSeconds?: number; // Total seconds focused with timer
  timerSessions?: number; // Number of focus sessions completed
  createdAt: string;
  updatedAt: string;
}

export interface DaySummary {
  date: string;
  total: number;
  completed: number;
  percent: number;
  highPriorityCount: number;
}

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak' | 'stopwatch';

export type TimerStatus = 'idle' | 'running' | 'paused';

export interface TimerSettings {
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  tickSoundEnabled: boolean;
  autoLogTimeToTarget: boolean;
}
