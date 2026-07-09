import { ClinicalRiskEngine } from './clinical-risk.engine';
import { RiskLevel } from 'src/common/enums';
import { PredictDto } from '../dto/predict.dto';

describe('ClinicalRiskEngine', () => {
  let engine: ClinicalRiskEngine;

  beforeEach(() => {
    engine = new ClinicalRiskEngine();
  });

  const basePatient: PredictDto = {
    name: 'Test Patient',
    age: 30,
    sex: 'male' as any,
    bmi: 22,
    smokingStatus: 'never' as any,
    packYears: 0,
    biomassExposure: false,
    occupationalDust: false,
    dyspnoeaGrade: 0,
    chronicCough: false,
    sputumProduction: false,
    wheezingHistory: false,
    cardiovascularDisease: false,
    diabetesMellitus: false,
    priorRespiratoryInfection: false,
  };

  it('produces a low risk score for a healthy young never-smoker', () => {
    const result = engine.run(basePatient, 'test-v1');
    expect(result.riskLevel).toBe(RiskLevel.LOW);
    expect(result.riskScore).toBeLessThan(25);
  });

  it('produces a high/critical risk score for a heavy smoker with symptoms', () => {
    const result = engine.run(
      {
        ...basePatient,
        age: 68,
        smokingStatus: 'current' as any,
        packYears: 45,
        dyspnoeaGrade: 3,
        chronicCough: true,
        wheezingHistory: true,
        occupationalDust: true,
        fev1Predicted: 55,
      },
      'test-v1',
    );
    expect([RiskLevel.HIGH, RiskLevel.CRITICAL]).toContain(result.riskLevel);
    expect(result.riskScore).toBeGreaterThan(60);
  });

  it('always returns feature contributions sorted by absolute impact descending', () => {
    const result = engine.run(
      { ...basePatient, smokingStatus: 'current' as any, packYears: 30, age: 55 },
      'test-v1',
    );
    for (let i = 1; i < result.featureContributions.length; i++) {
      expect(Math.abs(result.featureContributions[i - 1].shapValue)).toBeGreaterThanOrEqual(
        Math.abs(result.featureContributions[i].shapValue),
      );
    }
  });

  it('generates at least one clinical recommendation', () => {
    const result = engine.run(basePatient, 'test-v1');
    expect(result.clinicalRecommendations.length).toBeGreaterThan(0);
  });

  it('keeps confidence within a sane 0-100 bound', () => {
    const result = engine.run(basePatient, 'test-v1');
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(100);
  });
});
