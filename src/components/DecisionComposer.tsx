import React from 'react';
import { ArrowRight, Loader2, Plus, X } from 'lucide-react';
import { DECISION_PRESETS, type DecisionPreset } from '../data/presets.ts';
import type { FrameworkView } from '../types/decision.ts';

interface DecisionComposerProps {
  question: string;
  context: string;
  options: string[];
  preferredFramework: FrameworkView;
  isLoading: boolean;
  error: string | null;
  hasActiveAnalysis: boolean;
  onQuestionChange: (value: string) => void;
  onContextChange: (value: string) => void;
  onOptionsChange: (options: string[]) => void;
  onFrameworkChange: (view: FrameworkView) => void;
  onSubmit: (e: React.FormEvent) => void;
  onSelectPreset: (preset: DecisionPreset, autoRun?: boolean) => void;
  onCancelEdit?: () => void;
}

const FRAMEWORK_OPTIONS: Array<{ id: FrameworkView; label: string }> = [
  { id: 'pros-cons', label: 'Pros & Cons' },
  { id: 'comparison', label: 'Comparison Table' },
  { id: 'swot', label: 'SWOT Analysis' },
];

export const DecisionComposer: React.FC<DecisionComposerProps> = ({
  question,
  context,
  options,
  preferredFramework,
  isLoading,
  error,
  hasActiveAnalysis,
  onQuestionChange,
  onContextChange,
  onOptionsChange,
  onFrameworkChange,
  onSubmit,
  onSelectPreset,
  onCancelEdit,
}) => {
  const handleOptionInput = (index: number, value: string) => {
    const next = [...options];
    next[index] = value;
    onOptionsChange(next);
  };

  const handleAddOption = () => {
    if (options.length < 4) {
      onOptionsChange([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    const next = options.filter((_, i) => i !== index);
    onOptionsChange(next);
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              {hasActiveAnalysis ? 'Refine your decision brief' : 'What decision needs a tiebreaker?'}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Describe your dilemma and priorities. We will generate a structured Pros &amp; Cons ledger, a weighted Comparison Table, and a SWOT Analysis you can adjust live.
            </p>
          </div>
          {hasActiveAnalysis && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Analysis
            </button>
          )}
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-6">
          <div>
            <label htmlFor="decision-question" className="block text-sm font-medium text-slate-800 mb-2">
              Decision Question
            </label>
            <textarea
              id="decision-question"
              rows={2}
              value={question}
              onChange={(e) => onQuestionChange(e.target.value)}
              placeholder="e.g. Should I accept a VP role at a smaller startup or stay on track for Director at my current company?"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
              required
            />
          </div>

          <div>
            <label htmlFor="decision-context" className="block text-sm font-medium text-slate-800 mb-2">
              Context, Constraints &amp; Priorities <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              id="decision-context"
              rows={2}
              value={context}
              onChange={(e) => onContextChange(e.target.value)}
              placeholder="e.g. Budget limit, timeline, family considerations, risk tolerance, or must-have outcomes..."
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-sm font-medium text-slate-800">
                Options to Compare <span className="text-slate-400 font-normal">(Leave blank for AI to infer, or specify 2–4)</span>
              </label>
              {options.length < 4 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 px-2 rounded hover:bg-blue-50"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Option</span>
                </button>
              )}
            </div>

            {options.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-sm text-slate-500">
                  No manual options entered — AI will extract the core choices from your question.
                </span>
                <button
                  type="button"
                  onClick={() => onOptionsChange(['', ''])}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Enter manually
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {options.map((opt, index) => (
                  <div key={index} className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-mono text-slate-400 select-none">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => handleOptionInput(index, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      aria-label={`Remove option ${index + 1}`}
                      className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-slate-500">Start in view:</span>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80">
                {FRAMEWORK_OPTIONS.map((fw) => (
                  <button
                    key={fw.id}
                    type="button"
                    onClick={() => onFrameworkChange(fw.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      preferredFramework === fw.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {fw.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing Trade-Offs...</span>
                </>
              ) : (
                <>
                  <span>Break the Tie</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {!hasActiveAnalysis && (
        <section aria-labelledby="sample-dilemmas-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-4 px-1">
            <h2 id="sample-dilemmas-heading" className="text-sm font-semibold text-slate-800">
              Try a real-world dilemma
            </h2>
            <span className="text-xs text-slate-500">Select a scenario to populate or analyze right away</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DECISION_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{preset.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{preset.options.length} options</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {FRAMEWORK_OPTIONS.find((f) => f.id === preset.preferredFramework)?.label}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {preset.label}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {preset.question}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSelectPreset(preset, true)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    Analyze Now
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSelectPreset(preset, false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Load into Brief
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
