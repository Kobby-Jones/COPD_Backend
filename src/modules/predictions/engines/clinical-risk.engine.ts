import { Injectable } from '@nestjs/common';
import { classifyRisk, RecommendationPriority, RiskLevel } from 'src/common/enums';
import {
  ClinicalRecommendation,
  FeatureContribution,
  ShapExplanation,
} from '../interfaces/prediction-result.interface';
import { PredictDto } from '../dto/predict.dto';

export interface ClinicalEngineOutput {
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  baselineProbability: number;
  featureContributions: FeatureContribution[];
  clinicalRecommendations: ClinicalRecommendation[];
  shapExplanation: ShapExplanation;
}

interface WeightedFeature {
  feature: string;
  value: string | number;
  weight: number; // additive log-odds-style contribution; positive = raises risk
}

const BASELINE_PROBABILITY = 0.22;

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function logit(p: number): number {
  return Math.log(p / (1 - p));
}

/**
 * Rule-based clinical risk model.
 *
 * This is a deterministic, fully-explainable stand-in for the trained
 * gradient-boosting ensemble referenced by the frontend (`GradientBoost
 * Ensemble v2.4.1`). It mirrors the same feature set as the questionnaire
 * form and produces SHAP-style output so the /predict response shape never
 * needs to change once a real trained model is swapped in — only this
 * class's `run()` method needs to be replaced (e.g. to call a Python
 * inference microservice, an ONNX model, or a hosted endpoint).
 */
@Injectable()
export class ClinicalRiskEngine {
  run(input: PredictDto, modelVersion: string): ClinicalEngineOutput {
    const weighted = this.computeWeightedFeatures(input);

    const totalLogit = logit(BASELINE_PROBABILITY) + weighted.reduce((sum, f) => sum + f.weight, 0);
    const probability = sigmoid(totalLogit);
    const riskScore = Math.max(3, Math.min(98, Math.round(probability * 100)));
    const riskLevel = classifyRisk(riskScore);

    const strongSignals = weighted.filter((f) => Math.abs(f.weight) >= 0.15).length;
    const confidence = Math.max(82, Math.min(98.5, 88 + strongSignals * 1.4));

    const maxAbsWeight = Math.max(...weighted.map((f) => Math.abs(f.weight)), 0.01);

    const featureContributions: FeatureContribution[] = weighted
      .filter((f) => Math.abs(f.weight) > 0.001)
      .map((f) => ({
        feature: f.feature,
        value: f.value,
        contribution: Math.round((Math.abs(f.weight) / maxAbsWeight) * 100),
        direction: (f.weight >= 0 ? 'positive' : 'negative') as 'positive' | 'negative',
        shapValue: parseFloat(f.weight.toFixed(3)),
      }))
      .sort((a, b) => Math.abs(b.shapValue) - Math.abs(a.shapValue))
      .slice(0, 10);

    const shapExplanation: ShapExplanation = {
      baseValue: BASELINE_PROBABILITY,
      outputValue: parseFloat(probability.toFixed(3)),
      features: featureContributions.map((f) => ({
        name: f.feature,
        value: f.value,
        shapValue: f.shapValue,
        normalizedImpact: Math.round((f.shapValue / maxAbsWeight) * 100),
      })),
    };

    const clinicalRecommendations = this.buildRecommendations(input, riskLevel, featureContributions);

    return {
      riskScore,
      riskLevel,
      confidence: parseFloat(confidence.toFixed(1)),
      baselineProbability: parseFloat((BASELINE_PROBABILITY * 100).toFixed(1)),
      featureContributions,
      clinicalRecommendations,
      shapExplanation,
    };
  }

  private computeWeightedFeatures(input: PredictDto): WeightedFeature[] {
    const features: WeightedFeature[] = [];

    // Smoking status + pack-years (dominant driver, matches GLOBAL_FEATURE_IMPORTANCE)
    const smokingWeight =
      input.smokingStatus === 'current' ? 0.95 : input.smokingStatus === 'former' ? 0.45 : 0.0;
    const packYearsExcess = Math.max(0, (input.packYears ?? 0) - 10);
    const packYearsWeight = Math.min(0.65, packYearsExcess * 0.014);
    features.push({
      feature: `Smoking (${input.packYears ?? 0} pack-years)`,
      value: `${this.smokingLabel(input.smokingStatus)}, ${input.packYears ?? 0}py`,
      weight: smokingWeight + packYearsWeight,
    });

    // Age
    const ageWeight = Math.max(0, (input.age - 40) * 0.018);
    features.push({ feature: `Age (${input.age} years)`, value: input.age, weight: ageWeight });

    // Dyspnoea grade
    features.push({
      feature: `Dyspnea Grade ${input.dyspnoeaGrade}`,
      value: `Grade ${input.dyspnoeaGrade}`,
      weight: input.dyspnoeaGrade * 0.2,
    });

    // Occupational dust
    features.push({
      feature: 'Occupational Dust',
      value: input.occupationalDust ? 'Yes' : 'No',
      weight: input.occupationalDust ? 0.3 : 0,
    });

    // Biomass exposure
    features.push({
      feature: 'Biomass Exposure',
      value: input.biomassExposure ? 'Yes' : 'No',
      weight: input.biomassExposure ? 0.22 : 0,
    });

    // Chronic cough
    features.push({
      feature: 'Chronic Cough',
      value: input.chronicCough ? 'Yes' : 'No',
      weight: input.chronicCough ? 0.26 : 0,
    });

    // Sputum production
    features.push({
      feature: 'Sputum Production',
      value: input.sputumProduction ? 'Yes' : 'No',
      weight: input.sputumProduction ? 0.16 : 0,
    });

    // Wheezing
    features.push({
      feature: 'Wheezing History',
      value: input.wheezingHistory ? 'Yes' : 'No',
      weight: input.wheezingHistory ? 0.28 : 0,
    });

    // Cardiovascular disease
    features.push({
      feature: 'Cardiovascular Disease',
      value: input.cardiovascularDisease ? 'Yes' : 'No',
      weight: input.cardiovascularDisease ? 0.2 : 0,
    });

    // Diabetes (slightly protective signal in this rule set, mirrors demo data)
    features.push({
      feature: input.diabetesMellitus ? 'Diabetes Mellitus' : 'No Diabetes',
      value: input.diabetesMellitus ? 'Yes' : 'No',
      weight: input.diabetesMellitus ? -0.05 : -0.04,
    });

    // Prior respiratory infection
    features.push({
      feature: 'Prior Respiratory Infection',
      value: input.priorRespiratoryInfection ? 'Yes' : 'No',
      weight: input.priorRespiratoryInfection ? 0.14 : 0,
    });

    // FEV1 % predicted
    if (input.fev1Predicted != null) {
      const fev1Weight = input.fev1Predicted < 80 ? (80 - input.fev1Predicted) * 0.014 : -0.08;
      features.push({
        feature: `FEV1 ${input.fev1Predicted}% predicted`,
        value: `${input.fev1Predicted}%`,
        weight: fev1Weight,
      });
    }

    // BMI
    let bmiWeight = 0;
    let bmiLabel = 'Normal';
    if (input.bmi < 20) {
      bmiWeight = 0.16;
      bmiLabel = 'Underweight';
    } else if (input.bmi > 30) {
      bmiWeight = -0.08;
      bmiLabel = 'Obese';
    } else if (input.bmi > 25) {
      bmiWeight = -0.02;
      bmiLabel = 'Overweight';
    }
    features.push({ feature: `BMI ${input.bmi} (${bmiLabel})`, value: input.bmi, weight: bmiWeight });

    return features;
  }

  private buildRecommendations(
    input: PredictDto,
    riskLevel: RiskLevel,
    topFeatures: FeatureContribution[],
  ): ClinicalRecommendation[] {
    const recommendations: ClinicalRecommendation[] = [];
    let idx = 1;
    const nextId = () => `rec-${idx++}`;

    if (riskLevel === RiskLevel.HIGH || riskLevel === RiskLevel.CRITICAL) {
      recommendations.push({
        id: nextId(),
        category: 'Immediate Action',
        priority: RecommendationPriority.IMMEDIATE,
        title: 'Spirometry Referral Required',
        description:
          `Patient presents with a ${riskLevel} COPD risk profile. Post-bronchodilator spirometry with ` +
          `FEV1/FVC ratio is strongly recommended within 7 days to confirm diagnosis. Consider pulmonology referral.`,
        icon: 'Stethoscope',
      });
    } else if (riskLevel === RiskLevel.MODERATE) {
      recommendations.push({
        id: nextId(),
        category: 'Further Assessment',
        priority: RecommendationPriority.SOON,
        title: 'Spirometry Recommended',
        description:
          'Moderate risk profile warrants baseline spirometry to rule out early airflow limitation, ' +
          'particularly given the combination of risk factors identified below.',
        icon: 'Stethoscope',
      });
    }

    if (input.smokingStatus !== 'never') {
      recommendations.push({
        id: nextId(),
        category: 'Smoking Cessation',
        priority:
          input.smokingStatus === 'current'
            ? RecommendationPriority.IMMEDIATE
            : RecommendationPriority.SOON,
        title:
          input.smokingStatus === 'current'
            ? 'Smoking Cessation Program'
            : 'Reinforce Continued Abstinence',
        description:
          input.smokingStatus === 'current'
            ? `${input.packYears} pack-year history is a primary driver of risk. Immediate referral to a ` +
              `cessation program is advised. NRT or pharmacotherapy (varenicline/bupropion) may be appropriate.`
            : `Patient has a former smoking history (${input.packYears} pack-years). Reinforce abstinence and ` +
              `monitor for relapse risk at each visit.`,
        icon: 'Ban',
      });
    }

    recommendations.push({
      id: nextId(),
      category: 'Follow-up Protocol',
      priority:
        riskLevel === RiskLevel.CRITICAL
          ? RecommendationPriority.IMMEDIATE
          : riskLevel === RiskLevel.HIGH
            ? RecommendationPriority.SOON
            : RecommendationPriority.ROUTINE,
      title:
        riskLevel === RiskLevel.CRITICAL ? 'Urgent Follow-up Assessment' : '6-Week Follow-up Assessment',
      description:
        'Schedule repeat spirometry and symptom review. Monitor O\u2082 saturation. Consider a 6-minute walk ' +
        'test. GOLD staging assessment is warranted if diagnosis is confirmed.',
      icon: 'Calendar',
    });

    if (input.occupationalDust || input.biomassExposure) {
      recommendations.push({
        id: nextId(),
        category: 'Environmental',
        priority: RecommendationPriority.ROUTINE,
        title: 'Exposure Mitigation Counseling',
        description:
          'Occupational/biomass exposure identified as a contributing risk factor. Discuss protective ' +
          'equipment, ventilation improvements, and exposure reduction strategies.',
        icon: 'Wind',
      });
    }

    recommendations.push({
      id: nextId(),
      category: 'Lifestyle',
      priority: RecommendationPriority.ROUTINE,
      title: 'Pulmonary Rehabilitation',
      description:
        'Evidence-based pulmonary rehabilitation programme recommended to improve exercise tolerance, ' +
        'reduce dyspnea, and improve quality of life.',
      icon: 'Activity',
    });

    return recommendations;
  }

  private smokingLabel(status: string): string {
    if (status === 'current') return 'Current';
    if (status === 'former') return 'Former';
    return 'Never';
  }
}
