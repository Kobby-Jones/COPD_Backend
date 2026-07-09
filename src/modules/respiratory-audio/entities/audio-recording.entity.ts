import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AudioRecordingStatus } from 'src/common/enums';
import { Patient } from 'src/modules/patients/entities/patient.entity';

/**
 * Represents one breathing-sound recording captured on-device by the user
 * (e.g. via a stethoscope/mic attachment) for the second detection mode:
 * a model trained on the ICBHI Respiratory Sound Database.
 *
 * The record is persisted regardless of whether a trained model is
 * currently deployed, so nothing is lost once inference becomes available
 * — recordings sitting at status "uploaded" can simply be re-analyzed later.
 */
@Entity('audio_recordings')
export class AudioRecording {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Patient, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'patientId' })
  patient?: Patient;

  @Column({ nullable: true })
  patientId?: string;

  @Column()
  originalFilename: string;

  @Column()
  storedFilename: string;

  @Column()
  storagePath: string;

  @Column()
  mimeType: string;

  @Column('int')
  sizeBytes: number;

  @Column('float', { nullable: true })
  durationSeconds?: number;

  @Column({ type: 'varchar', default: AudioRecordingStatus.UPLOADED })
  status: AudioRecordingStatus;

  @Column({ type: 'text', nullable: true })
  errorMessage?: string;

  @Column({ nullable: true })
  recordedBy?: string; // uploading user's id

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
