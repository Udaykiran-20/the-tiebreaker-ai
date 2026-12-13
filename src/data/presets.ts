import type { FrameworkView } from '../types/decision.ts';

export interface DecisionPreset {
  id: string;
  label: string;
  category: string;
  question: string;
  context: string;
  options: string[];
  preferredFramework: FrameworkView;
}

export const DECISION_PRESETS: DecisionPreset[] = [
  {
    id: 'preset_career',
    label: 'Startup CTO offer vs. Big Tech',
    category: 'Career',
    question: 'Should I leave my Senior Staff Engineer role at a public tech company to join a Series A startup as CTO?',
    context:
      'I have 18 months of personal savings, a mortgage, and two young kids. Current total comp is $340k; the startup offers $185k + 2.5% equity with 24 months of runway.',
    options: ['Join Series A Startup as CTO', 'Stay at Public Tech Company'],
    preferredFramework: 'pros-cons',
  },
  {
    id: 'preset_vehicle',
    label: 'Buy hybrid SUV vs. lease EV',
    category: 'Finance',
    question: 'Should I buy a 3-year-old hybrid SUV with cash or lease a new electric crossover for 36 months?',
    context:
      'I drive ~11,000 miles per year, mostly suburban commuting plus two 400-mile road trips annually. I have a garage with a 240V outlet.',
    options: ['Buy Used Hybrid SUV', 'Lease New Electric Crossover'],
    preferredFramework: 'comparison',
  },
  {
    id: 'preset_product',
    label: 'Enterprise tier vs. SMB growth',
    category: 'Strategy',
    question: 'Should our 8-person B2B SaaS team build an enterprise security tier or double down on self-serve SMB growth?',
    context:
      'Currently at $45k MRR growing 6% MoM from $49/mo self-serve teams. Two Fortune 500 prospects asked for SOC2, SSO, and custom SLAs at $2,500/mo.',
    options: ['Build Enterprise Security Tier', 'Double Down on Self-Serve SMB'],
    preferredFramework: 'swot',
  },
  {
    id: 'preset_relocation',
    label: 'Relocate to Austin vs. stay in Chicago',
    category: 'Life',
    question: 'Should we relocate from Chicago to Austin for a hybrid role or negotiate to remain remote in Chicago?',
    context:
      'Partner works remotely. Relocation includes a $15k stipend and 10% raise, but moves us farther from extended family and into hotter summers.',
    options: ['Relocate to Austin', 'Stay Remote in Chicago'],
    preferredFramework: 'comparison',
  },
];
