import React, { useState } from 'react';
import {
  Check,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
  Calendar,
  X,
  Save,
  ChevronDown,
  ChevronUp,
  Clock,
  Play,
} from 'lucide-react';
import { Target, Priority, GenderMode } from '../types';
import { shiftDate } from '../utils/dateUtils';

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

  // Priority indicator styles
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

  // Gender themed active styles
  const activeCheckboxClass = isGirl
    ? 'bg-rose-500 border-rose-500 text-white shadow-2xs ring-2 ring-rose-500/20'
    : 'bg-emerald-500 border-emerald-500 text-white shadow-2xs ring-2 ring-emerald-500/20';

  const hoverCheckboxClass = isGirl
    ? 'hover:border-rose-500 dark:hover:border-rose-400 hover:text-rose-500/40'
    : 'hover:border-emerald-500 dark:hover:border-emerald-400 hover:text-emerald-500/40';

  // Format logged focus time
  const formatTimeSpent = (secs?: number) => {
    if (!secs || secs < 60) return null;
    const hours = Math.floor(secs / 3600);
    const minutes = Math.floor((secs % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m focused`;
    }
    return `${minutes}m focused`;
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
        {/* Checkbox */}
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

        {/* Content */}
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

          {/* Note section */}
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

          {/* Metadata Row: Priority indicator & logged focus time without static pills */}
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

        {/* Action Controls */}
        <div className="flex items-center gap-0.5 shrink-0 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          {/* Quick Focus Timer Button */}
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

          {/* Reorder Up */}
          <button
            type="button"
            onClick={() => onMoveOrder(target.id, 'up')}
            disabled={index === 0}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            title="Move Up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>

          {/* Reorder Down */}
          <button
            type="button"
            onClick={() => onMoveOrder(target.id, 'down')}
            disabled={index === totalInList - 1}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            title="Move Down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          {/* Move to tomorrow */}
          <button
            type="button"
            onClick={() => onMoveToDate(target.id, tomorrowKey)}
            className="p-1 rounded-lg text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Move to tomorrow"
          >
            <Calendar className="w-3.5 h-3.5" />
          </button>

          {/* Edit */}
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Edit target"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          {/* Delete */}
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
