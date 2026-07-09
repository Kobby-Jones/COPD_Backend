import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import { ReportStatus, ReportType, RiskLevel } from 'src/common/enums';

@Entity('reports')
export class Report {
  @PrimaryColumn()
  id: string; // e.g. RPT-1720000000000

  @Column()
  patientId: string;

  @Column()
  patientName: string;

  @Column({ type: 'varchar' })
  type: ReportType;

  @Column()
  title: string;

  @Column({ type: 'varchar', nullable: true })
  riskLevel?: RiskLevel;

  @Column()
  generatedBy: string;

  @Column({ type: 'varchar', default: ReportStatus.READY })
  status: ReportStatus;

  @Column({ nullable: true })
  pdfPath?: string;

  @CreateDateColumn()
  generatedAt: Date;
}
