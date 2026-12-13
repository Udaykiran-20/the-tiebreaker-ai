export type FrameworkView = 'pros-cons' | 'comparison' | 'swot';

export type ImpactWeight = 1 | 2 | 3;

export interface DecisionOption {
  id: string;
  name: string;
  summary: string;
}

export interface WeightedPoint {
  id: string;
  text: string;
  detail: string;
  weight: ImpactWeight;
  enabled: boolean;
}

export interface OptionProsCons {
  optionId: string;
  pros: WeightedPoint[];
  cons: WeightedPoint[];
}

export interface CriterionAssessment {
  optionId: string;
  score: number; // 1 to 10
  note: string;
}

export interface ComparisonCriterion {
  id: string;
  name: string;
  description: string;
  weight: ImpactWeight;
  assessments: CriterionAssessment[];
}

export interface SwotItem {
  id: string;
  point: string;
  detail: string;
}

export interface OptionSwot {
  optionId: string;
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
  strategicTakeaway: string;
}

export interface DecisionVerdict {
  recommendedOptionId: string;
  headline: string;
  rationale: string;
  keyDecidingFactor: string;
  nextStep: string;
}

export interface DecisionAnalysis {
  id: string;
  title: string;
  question: string;
  context: string;
  createdAt: string;
  options: DecisionOption[];
  verdict: DecisionVerdict;
  prosCons: OptionProsCons[];
  comparison: ComparisonCriterion[];
  swot: OptionSwot[];
}

export interface AnalyzeDecisionRequest {
  question: string;
  context?: string;
  options?: string[];
  preferredFramework?: FrameworkView;
}

export interface EvaluateCriterionRequest {
  question: string;
  context?: string;
  options: DecisionOption[];
  criterionName: string;
}
