import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RiskLevel, Sex, SmokingStatus } from 'src/common/enums';
import { Prediction } from 'src/modules/predictions/entities/prediction.entity';

@Entity('patients')
export class Patient {
  @PrimaryColumn()
  id: string; // e.g. PT-2026-0847

  @Column()
  name: string;

  @Column('float')
  age: number;

  @Column({ type: 'varchar' })
  sex: Sex;

  @Column('float')
  bmi: number;

  @Column({ type: 'varchar' })
  smokingStatus: SmokingStatus;

  @Column('float', { default: 0 })
  packYears: number;

  @Column({ default: false })
  biomassExposure: boolean;

  @Column({ default: false })
  occupationalDust: boolean;

  @Column('int', { default: 0 })
  dyspnoeaGrade: number;

  @Column({ default: false })
  chronicCough: boolean;

  @Column({ default: false })
  sputumProduction: boolean;

  @Column({ default: false })
  wheezingHistory: boolean;

  @Column({ default: false })
  cardiovascularDisease: boolean;

  @Column({ default: false })
  diabetesMellitus: boolean;

  @Column({ default: false })
  priorRespiratoryInfection: boolean;

  @Column('float', { nullable: true })
  fev1Predicted?: number;

  @Column({ type: 'varchar', default: RiskLevel.LOW })
  latestRiskLevel: RiskLevel;

  @Column('float', { default: 0 })
  latestRiskScore: number;

  @Column({ nullable: true })
  lastAssessment?: Date;

  @Column({ nullable: true })
  department?: string;

  @Column({ nullable: true })
  referringDoctor?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Prediction, (prediction) => prediction.patient)
  predictions: Prediction[];
}
