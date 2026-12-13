import React, { useState } from 'react';
import { Search, Trash2, X } from 'lucide-react';
import type { DecisionAnalysis } from '../types/decision.ts';

interface HistorySidebarProps {
  history: DecisionAnalysis[];
  activeId: string | null;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectDecision: (decision: DecisionAnalysis) => void;
  onDeleteDecision: (id: string) => void;
  onNewDecision: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  history,
  activeId,
  isOpenMobile,
  onCloseMobile,
  onSelectDecision,
  onDeleteDecision,
  onNewDecision,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = history.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.question.toLowerCase().includes(q) ||
      item.options.some((o) => o.name.toLowerCase().includes(q))
    );
  });

  const content = (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">Saved Decisions</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono tabular-nums text-slate-400">{history.length}</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close saved decisions"
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div className="p-3 border-b border-slate-200">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter saved..."
              aria-label="Filter saved decisions"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {history.length === 0 ? (
          <div className="px-2 py-8 text-center space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              Your analyzed decisions and custom weight adjustments are saved here locally for quick return.
            </p>
            <button
              type="button"
              onClick={() => {
                onNewDecision();
                onCloseMobile();
              }}
              className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
            >
              Start a Decision
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-2 py-6 text-xs text-slate-500 text-center">
            No saved decisions match &ldquo;{searchQuery}&rdquo;.
          </p>
        ) : (
          filtered.map((item) => {
            const isActive = item.id === activeId;
            const dateLabel = new Date(item.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            });

            return (
              <div
                key={item.id}
                className={`group flex items-start justify-between gap-2 rounded-lg px-3 py-2.5 transition-colors ${
                  isActive
                    ? 'bg-blue-50/80 text-slate-900 border border-blue-200/80'
                    : 'hover:bg-slate-100/80 text-slate-700 border border-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectDecision(item);
                    onCloseMobile();
                  }}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {item.title}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span>{item.options.length} options</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{dateLabel}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDecision(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="p-1 text-slate-300 group-hover:text-slate-500 hover:!text-red-700 rounded transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[272px] shrink-0 bg-white border-r border-slate-200">
        {content}
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] bg-white border-r border-slate-200 h-full shadow-lg">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
