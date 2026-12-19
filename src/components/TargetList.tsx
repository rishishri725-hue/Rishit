import React, { useState, useMemo } from 'react';
import { TargetItem } from './TargetItem';
import { Target, FilterType, SortType, Priority, GenderMode } from '../types';
import { Search, SlidersHorizontal, CheckCheck, Inbox, CheckCircle2 } from 'lucide-react';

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

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) => t.title.toLowerCase().includes(q) || (t.note && t.note.toLowerCase().includes(q))
      );
    }

    // Status / priority filter
    if (filter === 'pending') {
      result = result.filter((t) => !t.completed);
    } else if (filter === 'completed') {
      result = result.filter((t) => t.completed);
    } else if (filter === 'high') {
      result = result.filter((t) => t.priority === 'high');
    }

    // Sort order
    if (sortBy === 'priority') {
      const priorityWeights: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
      result.sort((a, b) => {
        // Pending first, then priority weight
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return priorityWeights[b.priority] - priorityWeights[a.priority];
      });
    } else if (sortBy === 'time') {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      // Custom order
      result.sort((a, b) => a.order - b.order);
    }

    return result;
  }, [targets, filter, searchQuery, sortBy]);

  return (
    <div className="space-y-4">
      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        {/* Interactive Segmented Filter Tabs */}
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

        {/* Secondary controls: Search & Sort */}
        <div className="flex items-center gap-2">
          {/* Quick Search */}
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

          {/* Sort Selector */}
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

      {/* Target Items Container */}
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
        /* Empty State */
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

      {/* Batch Actions footer */}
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
