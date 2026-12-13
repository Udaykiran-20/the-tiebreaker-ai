import React, { useState } from 'react';
import { Award, Loader2, Minus, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { ComparisonCriterion, DecisionAnalysis, ImpactWeight } from '../types/decision.ts';
import { computeComparisonTotals } from '../utils/decisionMath.ts';

interface ComparisonTableViewProps {
  analysis: DecisionAnalysis;
  onUpdateAnalysis: (updated: DecisionAnalysis) => void;
}

export const ComparisonTableView: React.FC<ComparisonTableViewProps> = ({
  analysis,
  onUpdateAnalysis,
}) => {
  const [newCriterionName, setNewCriterionName] = useState('');
  const [isScoringCriterion, setIsScoringCriterion] = useState(false);
  const [criterionError, setCriterionError] = useState<string | null>(null);

  const totals = computeComparisonTotals(analysis);
  const maxAverage = Math.max(...totals.map((t) => t.normalizedOutOfTen), 0);
  const leaders = totals.filter((t) => Math.abs(t.normalizedOutOfTen - maxAverage) < 0.05);

  const updateCriterionWeight = (criterionId: string, weight: ImpactWeight) => {
    onUpdateAnalysis({
      ...analysis,
      comparison: analysis.comparison.map((row) =>
        row.id === criterionId ? { ...row, weight } : row
      ),
    });
  };

  const updateAssessmentScore = (criterionId: string, optionId: string, delta: number) => {
    onUpdateAnalysis({
      ...analysis,
      comparison: analysis.comparison.map((row) => {
        if (row.id !== criterionId) return row;
        return {
          ...row,
          assessments: row.assessments.map((a) => {
            if (a.optionId !== optionId) return a;
            const nextScore = Math.max(1, Math.min(10, a.score + delta));
            return { ...a, score: nextScore };
          }),
        };
      }),
    });
  };

  const removeCriterion = (criterionId: string) => {
    onUpdateAnalysis({
      ...analysis,
      comparison: analysis.comparison.filter((row) => row.id !== criterionId),
    });
  };

  const handleAddManualCriterion = () => {
    const name = newCriterionName.trim();
    if (!name) return;
    setCriterionError(null);

    const row: ComparisonCriterion = {
      id: `crit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      description: 'Custom evaluation criterion.',
      weight: 2,
      assessments: analysis.options.map((opt) => ({
        optionId: opt.id,
        score: 5,
        note: 'Adjust score from 1–10 based on your personal priorities.',
      })),
    };

    onUpdateAnalysis({
      ...analysis,
      comparison: [...analysis.comparison, row],
    });
    setNewCriterionName('');
  };

  const handleAddAiCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCriterionName.trim();
    if (!name || isScoringCriterion) return;

    setIsScoringCriterion(true);
    setCriterionError(null);

    try {
      const response = await fetch('/api/decisions/criterion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: analysis.question,
          context: analysis.context,
          options: analysis.options,
          criterionName: name,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to evaluate criterion.');
      }

      onUpdateAnalysis({
        ...analysis,
        comparison: [...analysis.comparison, data as ComparisonCriterion],
      });
      setNewCriterionName('');
    } catch (err) {
      setCriterionError(err instanceof Error ? err.message : 'Unable to score criterion.');
    } finally {
      setIsScoringCriterion(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-slate-600 w-[26%]">
                  Criterion &amp; Weight
                </th>
                {analysis.options.map((option) => (
                  <th
                    key={option.id}
                    scope="col"
                    className="py-3.5 px-5 text-xs font-semibold text-slate-900 border-l border-slate-200"
                  >
                    {option.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {analysis.comparison.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60 transition-colors align-top">
                  <td className="py-4 px-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{row.name}</div>
                        <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                          {row.description}
                        </p>
                      </div>
                      {analysis.comparison.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCriterion(row.id)}
                          aria-label={`Remove ${row.name}`}
                          className="p-1 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">Weight</span>
                      <div className="inline-flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50">
                        {([1, 2, 3] as ImpactWeight[]).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => updateCriterionWeight(row.id, w)}
                            className={`px-2 py-0.5 text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                              row.weight === w
                                ? 'bg-blue-700 text-white font-medium'
                                : 'text-slate-600 hover:bg-slate-200/70'
                            }`}
                          >
                            {w}×
                          </button>
                        ))}
                      </div>
                    </div>
                  </td>

                  {analysis.options.map((option) => {
                    const assessment = row.assessments.find((a) => a.optionId === option.id);
                    const score = assessment?.score ?? 5;
                    const note = assessment?.note ?? '';
                    const maxRowScore = Math.max(...row.assessments.map((a) => a.score));
                    const isRowBest =
                      score === maxRowScore &&
                      row.assessments.filter((a) => a.score === maxRowScore).length === 1;

                    return (
                      <td
                        key={option.id}
                        className="py-4 px-5 border-l border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={`text-lg font-mono font-semibold tabular-nums ${
                                isRowBest ? 'text-blue-700' : 'text-slate-900'
                              }`}
                            >
                              {score}
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-400">
                              / 10
                            </span>
                            {isRowBest && (
                              <span className="ml-1 text-[11px] font-medium text-blue-700">
                                Advantage
                              </span>
                            )}
                          </div>

                          <div className="inline-flex items-center border border-slate-200 rounded-md bg-white">
                            <button
                              type="button"
                              disabled={score <= 1}
                              onClick={() => updateAssessmentScore(row.id, option.id, -1)}
                              aria-label={`Decrease score for ${option.name} on ${row.name}`}
                              className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={score >= 10}
                              onClick={() => updateAssessmentScore(row.id, option.id, 1)}
                              aria-label={`Increase score for ${option.name} on ${row.name}`}
                              className="p-1 text-slate-500 hover:text-slate-900 border-l border-slate-200 disabled:opacity-30 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              isRowBest ? 'bg-blue-700' : 'bg-slate-400'
                            }`}
                            style={{ width: `${score * 10}%` }}
                          />
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">{note}</p>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50">
                <th scope="row" className="py-4 px-5 text-left">
                  <div className="text-sm font-semibold text-slate-900">Weighted Average</div>
                  <div className="text-xs font-normal text-slate-500">
                    Recalculates live as you adjust weights &amp; scores
                  </div>
                </th>
                {totals.map((summary) => {
                  const isLeader =
                    leaders.length === 1 && leaders[0]?.optionId === summary.optionId;
                  const isTiedLeader =
                    leaders.length > 1 &&
                    leaders.some((l) => l.optionId === summary.optionId);

                  return (
                    <td
                      key={summary.optionId}
                      className="py-4 px-5 border-l border-slate-200 align-middle"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={`text-xl font-mono font-semibold tabular-nums ${
                                isLeader ? 'text-blue-700' : 'text-slate-900'
                              }`}
                            >
                              {summary.normalizedOutOfTen.toFixed(1)}
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-500">
                              / 10
                            </span>
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-500">
                            {summary.weightedScore} of {summary.maxPossibleScore} weighted pts
                          </div>
                        </div>

                        {isLeader && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md px-2 py-1 whitespace-nowrap shrink-0">
                            <Award className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Leading</span>
                          </span>
                        )}
                        {isTiedLeader && (
                          <span className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md px-2 py-1 whitespace-nowrap shrink-0">
                            Tied
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <form
        onSubmit={handleAddAiCriterion}
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <div className="flex-1 min-w-0">
          <label htmlFor="new-criterion-input" className="sr-only">
            Add comparison criterion
          </label>
          <input
            id="new-criterion-input"
            type="text"
            value={newCriterionName}
            onChange={(e) => setNewCriterionName(e.target.value)}
            placeholder="Add another criterion to compare (e.g. Learning curve, Tax impact, Reversibility)..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          {criterionError && (
            <p className="mt-1.5 text-xs text-red-700">{criterionError}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            disabled={!newCriterionName.trim() || isScoringCriterion}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isScoringCriterion ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Scoring...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Score with AI</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={!newCriterionName.trim() || isScoringCriterion}
            onClick={handleAddManualCriterion}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add Blank Row
          </button>
        </div>
      </form>
    </div>
  );
};
