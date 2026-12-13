import React, { useState } from 'react';
import { AlertTriangle, Compass, ShieldAlert, ShieldCheck, Trash2, TrendingUp } from 'lucide-react';
import type { DecisionAnalysis, OptionSwot, SwotItem } from '../types/decision.ts';

interface SwotAnalysisViewProps {
  analysis: DecisionAnalysis;
  onUpdateAnalysis: (updated: DecisionAnalysis) => void;
}

type QuadrantKey = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';

const QUADRANTS: Array<{
  key: QuadrantKey;
  title: string;
  axis: string;
  accentClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'strengths',
    title: 'Strengths',
    axis: 'Internal · Helpful',
    accentClass: 'text-emerald-800',
    icon: ShieldCheck,
  },
  {
    key: 'weaknesses',
    title: 'Weaknesses',
    axis: 'Internal · Risk',
    accentClass: 'text-amber-800',
    icon: ShieldAlert,
  },
  {
    key: 'opportunities',
    title: 'Opportunities',
    axis: 'External · Tailwind',
    accentClass: 'text-blue-800',
    icon: TrendingUp,
  },
  {
    key: 'threats',
    title: 'Threats',
    axis: 'External · Headwind',
    accentClass: 'text-red-800',
    icon: AlertTriangle,
  },
];

export const SwotAnalysisView: React.FC<SwotAnalysisViewProps> = ({
  analysis,
  onUpdateAnalysis,
}) => {
  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    analysis.verdict.recommendedOptionId || analysis.options[0]?.id || ''
  );
  const [drafts, setDrafts] = useState<Record<QuadrantKey, string>>({
    strengths: '',
    weaknesses: '',
    opportunities: '',
    threats: '',
  });

  const activeOption =
    analysis.options.find((o) => o.id === selectedOptionId) ?? analysis.options[0];
  const activeSwot: OptionSwot | undefined = analysis.swot.find(
    (s) => s.optionId === activeOption?.id
  );

  if (!activeOption || !activeSwot) {
    return null;
  }

  const handleAddItem = (quadrant: QuadrantKey, e: React.FormEvent) => {
    e.preventDefault();
    const point = drafts[quadrant].trim();
    if (!point) return;

    const newItem: SwotItem = {
      id: `swot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      point,
      detail: 'Added manually to this strategic matrix.',
    };

    onUpdateAnalysis({
      ...analysis,
      swot: analysis.swot.map((entry) =>
        entry.optionId === activeOption.id
          ? { ...entry, [quadrant]: [...entry[quadrant], newItem] }
          : entry
      ),
    });

    setDrafts((prev) => ({ ...prev, [quadrant]: '' }));
  };

  const handleDeleteItem = (quadrant: QuadrantKey, itemId: string) => {
    onUpdateAnalysis({
      ...analysis,
      swot: analysis.swot.map((entry) =>
        entry.optionId === activeOption.id
          ? {
              ...entry,
              [quadrant]: entry[quadrant].filter((item) => item.id !== itemId),
            }
          : entry
      ),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
        <div className="space-y-0.5">
          <div className="text-xs font-medium text-slate-500">Inspecting SWOT Matrix For</div>
          <div className="text-sm font-semibold text-slate-900">{activeOption.name}</div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
          {analysis.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOptionId(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                opt.id === activeOption.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0">
          {QUADRANTS.map((quadrant, index) => {
            const Icon = quadrant.icon;
            const items = activeSwot[quadrant.key];
            const borderClasses = [
              index >= 2 ? 'md:border-t md:border-slate-200' : '',
              index % 2 === 1 ? 'md:border-l md:border-slate-200' : '',
            ].join(' ');

            return (
              <section key={quadrant.key} className={`p-6 flex flex-col justify-between gap-4 ${borderClasses}`}>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className={`inline-flex items-center gap-2 text-sm font-semibold ${quadrant.accentClass}`}>
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{quadrant.title}</span>
                    </div>
                    <span className="text-xs text-slate-500">{quadrant.axis}</span>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 group"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900">{item.point}</div>
                          <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(quadrant.key, item.id)}
                          aria-label={`Remove ${item.point}`}
                          className="p-1 text-slate-300 group-hover:text-slate-500 hover:!text-red-700 rounded transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <form
                  onSubmit={(e) => handleAddItem(quadrant.key, e)}
                  className="pt-3 border-t border-slate-100 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={drafts[quadrant.key]}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [quadrant.key]: e.target.value }))
                    }
                    placeholder={`Add ${quadrant.title.toLowerCase().slice(0, -1)}...`}
                    className="flex-1 min-w-0 rounded-md border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!drafts[quadrant.key].trim()}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </section>
            );
          })}
        </div>

        {activeSwot.strategicTakeaway && (
          <div className="p-5 bg-slate-50 border-t border-slate-200 flex items-start gap-3">
            <Compass className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <span className="text-xs font-semibold text-slate-800">Strategic Takeaway: </span>
              <span className="text-sm text-slate-600 leading-relaxed">
                {activeSwot.strategicTakeaway}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
