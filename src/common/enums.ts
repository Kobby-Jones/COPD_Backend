export enum RiskLevel {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum SmokingStatus {
  NEVER = 'never',
  FORMER = 'former',
  CURRENT = 'current',
}

export enum Sex {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
}

export enum RecommendationPriority {
  IMMEDIATE = 'immediate',
  SOON = 'soon',
  ROUTINE = 'routine',
}

export enum ReportType {
  INDIVIDUAL = 'individual',
  POPULATION = 'population',
  FOLLOWUP = 'followup',
  ALERT = 'alert',
}

export enum ReportStatus {
  READY = 'ready',
  PENDING = 'pending',
  SENT = 'sent',
}

export enum DetectionMode {
  CLINICAL = 'clinical',
  AUDIO = 'audio',
}

export enum AudioRecordingStatus {
  UPLOADED = 'uploaded',
  ANALYZING = 'analyzing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

/**
 * Risk banding shared by the clinical engine and (eventually) the audio
 * engine so both modes report risk on the same scale/labels the frontend
 * already understands (see lib/utils.ts `classifyRisk` on the frontend).
 */
export function classifyRisk(score: number): RiskLevel {
  if (score < 25) return RiskLevel.LOW;
  if (score < 50) return RiskLevel.MODERATE;
  if (score < 75) return RiskLevel.HIGH;
  return RiskLevel.CRITICAL;
}
