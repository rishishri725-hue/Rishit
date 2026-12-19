import React, { useState } from 'react';
import { Plus, AlignLeft, Flag } from 'lucide-react';
import { Priority, GenderMode } from '../types';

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
        {/* Main Title Input Row */}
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

          {/* Quick Note Toggle button */}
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

        {/* Optional Note Textarea */}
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

        {/* Controls Bar: Priority Segmented Selector + Submit Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 pl-1 border-t border-zinc-100 dark:border-zinc-800/60">
          {/* Priority selector */}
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

          {/* Add Target Button */}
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
