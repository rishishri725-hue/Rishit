import { Target, ThemeMode, GenderMode, TimerSettings } from '../types';
import { getTodayKey, shiftDate } from './dateUtils';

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
      timeSpentSeconds: 1500, // 25 min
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
      timeSpentSeconds: 1800, // 30 min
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
    // Yesterday completed target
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
    // Tomorrow planned target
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
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return getInitialTargets();
  } catch (err) {
    console.error('Failed to load targets from localStorage', err);
    return getInitialTargets();
  }
}

export function saveTargets(targets: Target[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(targets));
  } catch (err) {
    console.error('Failed to save targets to localStorage', err);
  }
}

export function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    // Default to dark as explicitly requested by user
    return 'dark';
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
    if (saved === 'boy' || saved === 'girl') {
      return saved;
    }
    return 'boy';
  } catch {
    return 'boy';
  }
}

export function saveSavedGender(gender: GenderMode): void {
  try {
    localStorage.setItem(GENDER_KEY, gender);
  } catch (err) {
    console.error('Failed to save gender mode', err);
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
