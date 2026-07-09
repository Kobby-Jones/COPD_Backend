import { RecommendationPriority, RiskLevel } from 'src/common/enums';

export interface FeatureContribution {
  feature: string;
  value: string | number;
  contribution: number;
  direction: 'positive' | 'negative';
  shapValue: number;
}

export interface ClinicalRecommendation {
  id: string;
  category: string;
  priority: RecommendationPriority;
  title: string;
  description: string;
  icon: string;
}

export interface ShapFeature {
  name: string;
  value: string | number;
  shapValue: number;
  normalizedImpact: number;
}

export interface ShapExplanation {
  baseValue: number;
  outputValue: number;
  features: ShapFeature[];
}

export interface PredictionResultDto {
  id: string;
  patientId: string;
  patientName: string;
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  baselineProbability: number;
  modelVersion: string;
  generatedAt: string;
  detectionMode: 'clinical' | 'audio';
  featureContributions: FeatureContribution[];
  clinicalRecommendations: ClinicalRecommendation[];
  shapExplanation: ShapExplanation;
}
