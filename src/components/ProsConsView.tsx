import React, { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { DecisionAnalysis, ImpactWeight, WeightedPoint } from '../types/decision.ts';
import { computeProsConsTally } from '../utils/decisionMath.ts';

interface ProsConsViewProps {
  analysis: DecisionAnalysis;
  onUpdateAnalysis: (updated: DecisionAnalysis) => void;
}

const WEIGHT_LABELS: Record<ImpactWeight, string> = {
  1: '1×',
  2: '2×',
  3: '3×',
};

export const ProsConsView: React.FC<ProsConsViewProps> = ({ analysis, onUpdateAnalysis }) => {
  const [drafts, setDrafts] = useState<Record<string, { type: 'pro' | 'con'; text: string }>>({});

  const updatePoint = (
    optionId: string,
    kind: 'pros' | 'cons',
    pointId: string,
    patch: Partial<WeightedPoint>
  ) => {
    const next: DecisionAnalysis = {
      ...analysis,
      prosCons: analysis.prosCons.map((entry) => {
        if (entry.optionId !== optionId) return entry;
        return {
          ...entry,
          [kind]: entry[kind].map((item) => (item.id === pointId ? { ...item, ...patch } : item)),
        };
      }),
    };
    onUpdateAnalysis(next);
  };

  const removePoint = (optionId: string, kind: 'pros' | 'cons', pointId: string) => {
    const next: DecisionAnalysis = {
      ...analysis,
      prosCons: analysis.prosCons.map((entry) => {
        if (entry.optionId !== optionId) return entry;
        return {
          ...entry,
          [kind]: entry[kind].filter((item) => item.id !== pointId),
        };
      }),
    };
    onUpdateAnalysis(next);
  };

  const addCustomPoint = (optionId: string, kind: 'pros' | 'cons', text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const newItem: WeightedPoint = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      detail: 'Added manually to reflect personal priorities.',
      weight: 2,
      enabled: true,
    };
    const next: DecisionAnalysis = {
      ...analysis,
      prosCons: analysis.prosCons.map((entry) => {
        if (entry.optionId !== optionId) return entry;
        return {
          ...entry,
          [kind]: [...entry[kind], newItem],
        };
      }),
    };
    onUpdateAnalysis(next);
    setDrafts((prev) => ({ ...prev, [optionId]: { type: kind === 'pros' ? 'pro' : 'con', text: '' } }));
  };

  const gridCols =
    analysis.options.length === 2
      ? 'lg:grid-cols-2'
      : analysis.options.length === 3
        ? 'lg:grid-cols-3'
        : 'lg:grid-cols-2';

  return (
    <div className={`grid grid-cols-1 ${gridCols} gap-6`}>
      {analysis.options.map((option) => {
        const entry = analysis.prosCons.find((p) => p.optionId === option.id) ?? {
          optionId: option.id,
          pros: [],
          cons: [],
        };
        const tally = computeProsConsTally(entry);
        const totalMagnitude = tally.prosPoints + tally.consPoints;
        const proRatio = totalMagnitude > 0 ? (tally.prosPoints / totalMagnitude) * 100 : 50;
        const draft = drafts[option.id] ?? { type: 'pro', text: '' };

        return (
          <section
            key={option.id}
            className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
          >
            <div className="p-5 border-b border-slate-200 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{option.name}</h2>
                  <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">{option.summary}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-slate-500">Net Balance</div>
                  <div
                    className={`text-base font-mono font-semibold tabular-nums ${
                      tally.netPoints > 0
                        ? 'text-emerald-700'
                        : tally.netPoints < 0
                          ? 'text-red-700'
                          : 'text-slate-700'
                    }`}
                  >
                    {tally.netPoints > 0 ? `+${tally.netPoints}` : tally.netPoints}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-1.5 w-full bg-red-100 rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-200"
                    style={{ width: `${proRatio}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600">
                  <span className="text-emerald-700">
                    Pros +{tally.prosPoints} ({tally.activeProsCount})
                  </span>
                  <span className="text-red-700">
                    Cons -{tally.consPoints} ({tally.activeConsCount})
                  </span>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-200 flex-1">
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pros</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {entry.pros.map((item) => (
                    <li
                      key={item.id}
                      className={`py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 transition-opacity ${
                        item.enabled ? 'opacity-100' : 'opacity-45'
                      }`}
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) =>
                            updatePoint(option.id, 'pros', item.id, { enabled: e.target.checked })
                          }
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium text-slate-900 ${
                              item.enabled ? '' : 'line-through'
                            }`}
                          >
                            {item.text}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                        </div>
                      </label>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="inline-flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50">
                          {([1, 2, 3] as ImpactWeight[]).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => updatePoint(option.id, 'pros', item.id, { weight: w })}
                              title={`Set weight ${w}x`}
                              className={`px-1.5 py-0.5 text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                                item.weight === w
                                  ? 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:bg-slate-200/70'
                              }`}
                            >
                              {WEIGHT_LABELS[w]}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => removePoint(option.id, 'pros', item.id)}
                          aria-label={`Delete pro: ${item.text}`}
                          className="p-1 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cons</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {entry.cons.map((item) => (
                    <li
                      key={item.id}
                      className={`py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 transition-opacity ${
                        item.enabled ? 'opacity-100' : 'opacity-45'
                      }`}
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) =>
                            updatePoint(option.id, 'cons', item.id, { enabled: e.target.checked })
                          }
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium text-slate-900 ${
                              item.enabled ? '' : 'line-through'
                            }`}
                          >
                            {item.text}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                        </div>
                      </label>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="inline-flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50">
                          {([1, 2, 3] as ImpactWeight[]).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => updatePoint(option.id, 'cons', item.id, { weight: w })}
                              title={`Set weight ${w}x`}
                              className={`px-1.5 py-0.5 text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                                item.weight === w
                                  ? 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:bg-slate-200/70'
                              }`}
                            >
                              {WEIGHT_LABELS[w]}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => removePoint(option.id, 'cons', item.id)}
                          aria-label={`Delete con: ${item.text}`}
                          className="p-1 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCustomPoint(option.id, draft.type === 'pro' ? 'pros' : 'cons', draft.text);
              }}
              className="p-4 bg-slate-50 border-t border-slate-200 flex items-center gap-2"
            >
              <select
                value={draft.type}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [option.id]: { ...draft, type: e.target.value as 'pro' | 'con' },
                  }))
                }
                aria-label={`Point type for ${option.name}`}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="pro">Add Pro</option>
                <option value="con">Add Con</option>
              </select>
              <input
                type="text"
                value={draft.text}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [option.id]: { ...draft, text: e.target.value },
                  }))
                }
                placeholder="Add your own factor..."
                className="flex-1 min-w-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.text.trim()}
                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Add
              </button>
            </form>
          </section>
        );
      })}
    </div>
  );
};
