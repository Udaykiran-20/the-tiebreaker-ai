import type { DecisionAnalysis, OptionProsCons } from '../types/decision.ts';

export interface OptionScoreSummary {
  optionId: string;
  optionName: string;
  weightedScore: number;
  maxPossibleScore: number;
  normalizedOutOfTen: number;
}

export interface ProsConsTally {
  optionId: string;
  prosPoints: number;
  consPoints: number;
  netPoints: number;
  activeProsCount: number;
  activeConsCount: number;
}

export function computeComparisonTotals(analysis: DecisionAnalysis): OptionScoreSummary[] {
  const maxWeightSum = analysis.comparison.reduce((acc, row) => acc + row.weight, 0);

  return analysis.options.map((option) => {
    let weightedSum = 0;
    for (const row of analysis.comparison) {
      const assessment = row.assessments.find((a) => a.optionId === option.id);
      const score = assessment?.score ?? 0;
      weightedSum += score * row.weight;
    }
    const maxPossible = maxWeightSum * 10;
    const normalizedOutOfTen = maxWeightSum > 0 ? weightedSum / maxWeightSum : 0;

    return {
      optionId: option.id,
      optionName: option.name,
      weightedScore: weightedSum,
      maxPossibleScore: maxPossible,
      normalizedOutOfTen,
    };
  });
}

export function computeProsConsTally(entry: OptionProsCons): ProsConsTally {
  const activePros = entry.pros.filter((p) => p.enabled);
  const activeCons = entry.cons.filter((c) => c.enabled);

  const prosPoints = activePros.reduce((sum, item) => sum + item.weight, 0);
  const consPoints = activeCons.reduce((sum, item) => sum + item.weight, 0);

  return {
    optionId: entry.optionId,
    prosPoints,
    consPoints,
    netPoints: prosPoints - consPoints,
    activeProsCount: activePros.length,
    activeConsCount: activeCons.length,
  };
}

export function formatDecisionAsMarkdown(analysis: DecisionAnalysis): string {
  const lines: string[] = [];
  const totals = computeComparisonTotals(analysis);
  const recommended = analysis.options.find((o) => o.id === analysis.verdict.recommendedOptionId);

  lines.push(`# ${analysis.title}`);
  lines.push('');
  lines.push(`**Decision:** ${analysis.question}`);
  if (analysis.context) {
    lines.push(`**Context:** ${analysis.context}`);
  }
  lines.push('');
  lines.push(`## Verdict: ${recommended?.name ?? 'Recommended Option'}`);
  lines.push(`- **Summary:** ${analysis.verdict.headline}`);
  lines.push(`- **Rationale:** ${analysis.verdict.rationale}`);
  lines.push(`- **Key Deciding Factor:** ${analysis.verdict.keyDecidingFactor}`);
  lines.push(`- **Next Step:** ${analysis.verdict.nextStep}`);
  lines.push('');

  lines.push('## Pros & Cons');
  for (const option of analysis.options) {
    const entry = analysis.prosCons.find((p) => p.optionId === option.id);
    lines.push(`### ${option.name}`);
    if (entry) {
      lines.push('**Pros:**');
      entry.pros
        .filter((p) => p.enabled)
        .forEach((p) => lines.push(`- (${p.weight}x) **${p.text}** — ${p.detail}`));
      lines.push('**Cons:**');
      entry.cons
        .filter((c) => c.enabled)
        .forEach((c) => lines.push(`- (${c.weight}x) **${c.text}** — ${c.detail}`));
    }
    lines.push('');
  }

  lines.push('## Weighted Comparison Matrix');
  const header = `| Criterion (Weight) | ${analysis.options.map((o) => o.name).join(' | ')} |`;
  const divider = `| --- | ${analysis.options.map(() => '---').join(' | ')} |`;
  lines.push(header);
  lines.push(divider);
  for (const row of analysis.comparison) {
    const cells = analysis.options.map((opt) => {
      const a = row.assessments.find((item) => item.optionId === opt.id);
      return a ? `**${a.score}/10** — ${a.note}` : '—';
    });
    lines.push(`| ${row.name} (${row.weight}x) | ${cells.join(' | ')} |`);
  }
  const totalCells = totals.map((t) => `**${t.normalizedOutOfTen.toFixed(1)}/10** (${t.weightedScore}/${t.maxPossibleScore} pts)`);
  lines.push(`| **Weighted Average** | ${totalCells.join(' | ')} |`);
  lines.push('');

  lines.push('## SWOT Analysis');
  for (const option of analysis.options) {
    const swot = analysis.swot.find((s) => s.optionId === option.id);
    if (!swot) continue;
    lines.push(`### ${option.name}`);
    lines.push('**Strengths:**');
    swot.strengths.forEach((s) => lines.push(`- **${s.point}**: ${s.detail}`));
    lines.push('**Weaknesses:**');
    swot.weaknesses.forEach((w) => lines.push(`- **${w.point}**: ${w.detail}`));
    lines.push('**Opportunities:**');
    swot.opportunities.forEach((o) => lines.push(`- **${o.point}**: ${o.detail}`));
    lines.push('**Threats:**');
    swot.threats.forEach((t) => lines.push(`- **${t.point}**: ${t.detail}`));
    lines.push(`*Strategic Takeaway:* ${swot.strategicTakeaway}`);
    lines.push('');
  }

  return lines.join('\n');
}
