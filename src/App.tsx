/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Columns3, Grid2x2, ListChecks, Menu, Plus } from 'lucide-react';
import { AnalysisSkeleton } from './components/AnalysisSkeleton.tsx';
import { ComparisonTableView } from './components/ComparisonTableView.tsx';
import { DecisionComposer } from './components/DecisionComposer.tsx';
import { HistorySidebar } from './components/HistorySidebar.tsx';
import { ProsConsView } from './components/ProsConsView.tsx';
import { SwotAnalysisView } from './components/SwotAnalysisView.tsx';
import { VerdictPanel } from './components/VerdictPanel.tsx';
import type { DecisionPreset } from './data/presets.ts';
import type { DecisionAnalysis, FrameworkView } from './types/decision.ts';

const STORAGE_KEY = 'tiebreaker_saved_decisions_v1';

const FRAMEWORK_TABS: Array<{
  id: FrameworkView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'pros-cons', label: 'Pros & Cons', icon: ListChecks },
  { id: 'comparison', label: 'Comparison Table', icon: Columns3 },
  { id: 'swot', label: 'SWOT Analysis', icon: Grid2x2 },
];

export default function App() {
  const [history, setHistory] = useState<DecisionAnalysis[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as DecisionAnalysis[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [activeId, setActiveId] = useState<string | null>(() => history[0]?.id ?? null);
  const [activeFramework, setActiveFramework] = useState<FrameworkView>('pros-cons');
  const [isEditingBrief, setIsEditingBrief] = useState<boolean>(() => history.length === 0);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const [question, setQuestion] = useState('');
  const [context, setContext] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const activeAnalysis = history.find((item) => item.id === activeId) ?? null;

  const runAnalysis = async (payload: {
    question: string;
    context: string;
    options: string[];
    preferredFramework: FrameworkView;
  }) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/decisions/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate decision analysis.');
      }

      const created = data as DecisionAnalysis;
      setHistory((prev) => [created, ...prev]);
      setActiveId(created.id);
      setActiveFramework(payload.preferredFramework);
      setIsEditingBrief(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error analyzing decision.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isLoading) return;
    await runAnalysis({
      question,
      context,
      options: options.map((o) => o.trim()).filter(Boolean),
      preferredFramework: activeFramework,
    });
  };

  const handleSelectPreset = async (preset: DecisionPreset, autoRun = false) => {
    setQuestion(preset.question);
    setContext(preset.context);
    setOptions(preset.options);
    setActiveFramework(preset.preferredFramework);
    setError(null);

    if (autoRun) {
      await runAnalysis({
        question: preset.question,
        context: preset.context,
        options: preset.options,
        preferredFramework: preset.preferredFramework,
      });
    }
  };

  const handleNewDecision = () => {
    setQuestion('');
    setContext('');
    setOptions(['', '']);
    setError(null);
    setIsEditingBrief(true);
  };

  const handleEditActiveBrief = () => {
    if (!activeAnalysis) return;
    setQuestion(activeAnalysis.question);
    setContext(activeAnalysis.context);
    setOptions(activeAnalysis.options.map((o) => o.name));
    setError(null);
    setIsEditingBrief(true);
  };

  const handleReanalyze = async () => {
    if (!activeAnalysis || isLoading) return;
    await runAnalysis({
      question: activeAnalysis.question,
      context: activeAnalysis.context,
      options: activeAnalysis.options.map((o) => o.name),
      preferredFramework: activeFramework,
    });
  };

  const handleUpdateAnalysis = (updated: DecisionAnalysis) => {
    setHistory((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleSelectSaved = (decision: DecisionAnalysis) => {
    setActiveId(decision.id);
    setIsEditingBrief(false);
    setError(null);
  };

  const handleDeleteSaved = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeId === id) {
        const nextActive = next[0]?.id ?? null;
        setActiveId(nextActive);
        if (!nextActive) {
          setIsEditingBrief(true);
        }
      }
      return next;
    });
  };

  const handleHeaderFrameworkClick = (view: FrameworkView) => {
    setActiveFramework(view);
    if (activeAnalysis) {
      setIsEditingBrief(false);
    }
  };

  const handleScrollToTemplates = () => {
    setIsEditingBrief(true);
    window.setTimeout(() => {
      document.getElementById('sample-dilemmas-heading')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNewDecision();
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          The Tiebreaker
        </a>

        <nav
          aria-label="Analysis frameworks"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => handleHeaderFrameworkClick('pros-cons')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isEditingBrief && activeFramework === 'pros-cons' && activeAnalysis
                ? 'text-slate-900 underline'
                : ''
            }`}
          >
            Pros &amp; Cons
          </button>
          <button
            type="button"
            onClick={() => handleHeaderFrameworkClick('comparison')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isEditingBrief && activeFramework === 'comparison' && activeAnalysis
                ? 'text-slate-900 underline'
                : ''
            }`}
          >
            Comparison
          </button>
          <button
            type="button"
            onClick={() => handleHeaderFrameworkClick('swot')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isEditingBrief && activeFramework === 'swot' && activeAnalysis
                ? 'text-slate-900 underline'
                : ''
            }`}
          >
            SWOT
          </button>
          <button
            type="button"
            onClick={handleScrollToTemplates}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Examples
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleNewDecision}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Decision</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <HistorySidebar
          history={history}
          activeId={activeId}
          isOpenMobile={isMobileDrawerOpen}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
          onSelectDecision={handleSelectSaved}
          onDeleteDecision={handleDeleteSaved}
          onNewDecision={handleNewDecision}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-[1160px] mx-auto space-y-6">
            <div className="lg:hidden flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
                <span>Saved Decisions ({history.length})</span>
              </button>
            </div>

            {isLoading ? (
              <AnalysisSkeleton />
            ) : isEditingBrief || !activeAnalysis ? (
              <DecisionComposer
                question={question}
                context={context}
                options={options}
                preferredFramework={activeFramework}
                isLoading={isLoading}
                error={error}
                hasActiveAnalysis={Boolean(activeAnalysis)}
                onQuestionChange={setQuestion}
                onContextChange={setContext}
                onOptionsChange={setOptions}
                onFrameworkChange={setActiveFramework}
                onSubmit={handleSubmitBrief}
                onSelectPreset={handleSelectPreset}
                onCancelEdit={() => setIsEditingBrief(false)}
              />
            ) : (
              <>
                {error && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                  </div>
                )}

                <VerdictPanel
                  analysis={activeAnalysis}
                  isRefreshing={isLoading}
                  onEditBrief={handleEditActiveBrief}
                  onReanalyze={handleReanalyze}
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div
                    role="tablist"
                    aria-label="Decision analysis frameworks"
                    className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg border border-slate-200 self-start"
                  >
                    {FRAMEWORK_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeFramework === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          aria-selected={isActive}
                          type="button"
                          onClick={() => setActiveFramework(tab.id)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-500">
                    {activeFramework === 'pros-cons' &&
                      'Toggle points or adjust impact weights (1×–3×) to recalculate net balance.'}
                    {activeFramework === 'comparison' &&
                      'Adjust criteria weights or scores (1–10) to test what shifts the leader.'}
                    {activeFramework === 'swot' &&
                      'Switch between options to inspect internal factors and external risks.'}
                  </p>
                </div>

                {activeFramework === 'pros-cons' && (
                  <ProsConsView
                    analysis={activeAnalysis}
                    onUpdateAnalysis={handleUpdateAnalysis}
                  />
                )}
                {activeFramework === 'comparison' && (
                  <ComparisonTableView
                    analysis={activeAnalysis}
                    onUpdateAnalysis={handleUpdateAnalysis}
                  />
                )}
                {activeFramework === 'swot' && (
                  <SwotAnalysisView
                    key={activeAnalysis.id}
                    analysis={activeAnalysis}
                    onUpdateAnalysis={handleUpdateAnalysis}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
