import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, X, RotateCcw, ArrowRightLeft, CornerDownLeft, Eye } from 'lucide-react';
import { HistoryItem } from '../types';

interface HistoryPanelProps {
  history: HistoryItem[];
  onClearAll: () => void;
  onDeleteIndividual: (id: string) => void;
  onSelectExpression: (expression: string) => void;
  onSelectResult: (result: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  onClearAll,
  onDeleteIndividual,
  onSelectExpression,
  onSelectResult,
  isOpen,
  onClose,
}) => {
  const formatTime = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="history-panel-overlay"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
          className="absolute inset-x-0 bottom-0 z-40 bg-slate-50/98 dark:bg-slate-900/98 backdrop-blur-md rounded-t-3xl p-6 shadow-2xl border-t border-slate-100 dark:border-slate-800 flex flex-col h-[75%] max-h-[85%]"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-100 dark:border-white/5">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-white">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-semibold text-zinc-800 dark:text-white">
                Calculation History
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <button
                  id="clear-all-history-btn"
                  onClick={onClearAll}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 dark:bg-white/5 dark:hover:bg-white/10 text-rose-600 dark:text-rose-400 border border-zinc-200/50 dark:border-white/5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
              <button
                id="close-history-btn"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-zinc-200 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-600 dark:hover:text-white/60 transition-colors cursor-pointer"
                aria-label="Close History"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Items List / Empty State */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 pb-4">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="p-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 animate-pulse">
                  <RotateCcw className="w-8 h-8" />
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    No calculations yet
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                    Formulas you evaluate will appear here for fast retrieval and expression editing.
                  </p>
                </div>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {history.map((item) => (
                  <motion.div
                    key={item.id}
                    layoutId={item.id}
                    initial={{ opacity: 0, height: 0, scale: 0.95 }}
                    animate={{ opacity: 1, height: 'auto', scale: 1 }}
                    exit={{ opacity: 0, height: 0, scale: 0.95 }}
                    transition={{ type: 'spring', duration: 0.3 }}
                    className="group relative flex flex-col p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm hover:shadow-md transition-shadow"
                  >
                    {/* Timestamp & Actions */}
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                        {formatTime(item.timestamp)}
                      </span>
                      <button
                        id={`delete-history-${item.id}-btn`}
                        onClick={() => onDeleteIndividual(item.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-all cursor-pointer"
                        aria-label="Delete history record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Expression string */}
                    <div className="text-right text-xs font-mono text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap scrollbar-none py-1">
                      {item.expression}
                    </div>

                    {/* Result */}
                    <div className="text-right text-base font-semibold font-mono text-zinc-900 dark:text-white mt-0.5 overflow-x-auto whitespace-nowrap scrollbar-none">
                      = {item.result}
                    </div>

                    {/* Quick click retrieval triggers */}
                    <div className="flex gap-2.5 mt-3 pt-2 border-t border-zinc-100 dark:border-white/5 text-[10px] font-semibold text-zinc-400 dark:text-white/40">
                      <button
                        id={`load-exp-${item.id}-btn`}
                        onClick={() => onSelectExpression(item.expression)}
                        className="flex items-center gap-1 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                        <span>Load Formula</span>
                      </button>
                      <button
                        id={`insert-res-${item.id}-btn`}
                        onClick={() => onSelectResult(item.result)}
                        className="flex items-center gap-1 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <CornerDownLeft className="w-3 h-3" />
                        <span>Insert Result</span>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
