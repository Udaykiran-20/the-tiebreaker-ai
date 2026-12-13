import React, { useState } from 'react';
import { Check, Copy, PencilLine, RefreshCw, Scale } from 'lucide-react';
import type { DecisionAnalysis } from '../types/decision.ts';
import { computeComparisonTotals, formatDecisionAsMarkdown } from '../utils/decisionMath.ts';

interface VerdictPanelProps {
  analysis: DecisionAnalysis;
  isRefreshing: boolean;
  onEditBrief: () => void;
  onReanalyze: () => void;
}

export const VerdictPanel: React.FC<VerdictPanelProps> = ({
  analysis,
  isRefreshing,
  onEditBrief,
  onReanalyze,
}) => {
  const [copied, setCopied] = useState(false);

  const aiRecommended = analysis.options.find((o) => o.id === analysis.verdict.recommendedOptionId);
  const totals = computeComparisonTotals(analysis);
  const sortedTotals = [...totals].sort((a, b) => b.normalizedOutOfTen - a.normalizedOutOfTen);
  const liveLeader = sortedTotals[0];
  const runnerUp = sortedTotals[1];
  const isTie =
    liveLeader &&
    runnerUp &&
    Math.abs(liveLeader.normalizedOutOfTen - runnerUp.normalizedOutOfTen) < 0.05;

  const leaderDiffersFromAi =
    !isTie && liveLeader && aiRecommended && liveLeader.optionId !== aiRecommended.id;

  const formattedDate = new Date(analysis.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(formatDecisionAsMarkdown(analysis));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently in restricted iframes
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{analysis.options.length} options evaluated</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formattedDate}</span>
            {analysis.context && (
              <>
                <span aria-hidden="true">·</span>
                <span>Context included</span>
              </>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
            {analysis.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{analysis.question}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditBrief}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PencilLine className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Brief</span>
          </button>
          <button
            type="button"
            onClick={onReanalyze}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isRefreshing ? 'Refreshing...' : 'Re-analyze'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/50">
        <div className="lg:col-span-7 p-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>Recommended Path: {aiRecommended?.name ?? 'Primary Option'}</span>
            </div>
            {leaderDiffersFromAi && liveLeader && (
              <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
                Your weighted scores favor {liveLeader.optionName} ({liveLeader.normalizedOutOfTen.toFixed(1)}/10)
              </span>
            )}
            {isTie && liveLeader && runnerUp && (
              <span className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
                Weighted scores tied at {liveLeader.normalizedOutOfTen.toFixed(1)}/10
              </span>
            )}
          </div>
          <p className="text-base font-semibold text-slate-900 leading-snug">
            {analysis.verdict.headline}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            {analysis.verdict.rationale}
          </p>
        </div>

        <div className="lg:col-span-5 p-6 space-y-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Key Deciding Factor</div>
            <p className="mt-1 text-sm text-slate-800 leading-relaxed">
              {analysis.verdict.keyDecidingFactor}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-200">
            <div className="text-xs font-medium text-slate-500">Immediate Validation Step</div>
            <p className="mt-1 text-sm text-slate-800 leading-relaxed">
              {analysis.verdict.nextStep}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
