import React, { useRef, useState } from 'react';
import { X, Download, Upload, RotateCcw, Check, AlertCircle, Database } from 'lucide-react';
import { Target } from '../types';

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
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Header */}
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

        {/* Stats card */}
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

        {/* Actions list */}
        <div className="space-y-2">
          {/* Export */}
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

          {/* Import */}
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

          {/* Reset to demo */}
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

        {/* Footer */}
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
