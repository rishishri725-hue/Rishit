import React from 'react';
import { Sun, Moon, Calendar, Database, Sparkles, Zap, Heart } from 'lucide-react';
import { ThemeMode, GenderMode } from '../types';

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
            <Calendar className={`w-3.5 h-3.5 ${isGirl ? 'text-rose-500' : 'text-sky-500'}`} />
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
