import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { DetectionMode, RiskLevel } from 'src/common/enums';
import { Patient } from 'src/modules/patients/entities/patient.entity';
import {
  ClinicalRecommendation,
  FeatureContribution,
  ShapExplanation,
} from '../interfaces/prediction-result.interface';

@Entity('predictions')
export class Prediction {
  @PrimaryColumn()
  id: string; // e.g. PRED-1720000000000

  @ManyToOne(() => Patient, (patient) => patient.predictions, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'patientId' })
  patient?: Patient;

  @Column({ nullable: true })
  patientId?: string;

  @Column()
  patientName: string;

  @Column({ type: 'varchar', default: DetectionMode.CLINICAL })
  detectionMode: DetectionMode;

  @Column('float')
  riskScore: number;

  @Column({ type: 'varchar' })
  riskLevel: RiskLevel;

  @Column('float')
  confidence: number;

  @Column('float')
  baselineProbability: number;

  @Column()
  modelVersion: string;

  @Column({ nullable: true })
  audioRecordingId?: string;

  @Column({ type: 'simple-json' })
  featureContributions: FeatureContribution[];

  @Column({ type: 'simple-json' })
  clinicalRecommendations: ClinicalRecommendation[];

  @Column({ type: 'simple-json' })
  shapExplanation: ShapExplanation;

  @Column({ type: 'simple-json', nullable: true })
  inputSnapshot?: Record<string, any>;

  @CreateDateColumn()
  generatedAt: Date;
}
