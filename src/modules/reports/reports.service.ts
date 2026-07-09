import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as path from 'path';
import { Repository } from 'typeorm';
import { ReportStatus, ReportType } from 'src/common/enums';
import { PatientsService } from '../patients/patients.service';
import { Report } from './entities/report.entity';
import { ReportPdfService } from './pdf/report-pdf.service';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report) private readonly reportsRepo: Repository<Report>,
    private readonly patientsService: PatientsService,
    private readonly reportPdfService: ReportPdfService,
    private readonly configService: ConfigService,
  ) {}

  async findAll(): Promise<Report[]> {
    return this.reportsRepo.find({ order: { generatedAt: 'DESC' } });
  }

  async findById(id: string): Promise<Report> {
    const report = await this.reportsRepo.findOne({ where: { id } });
    if (!report) throw new NotFoundException(`Report ${id} not found`);
    return report;
  }

  async generate(
    patientId: string,
    type: ReportType,
    generatedBy: string,
  ): Promise<Report> {
    const patient = patientId !== 'POPULATION' ? await this.patientsService.findById(patientId) : null;

    const title =
      type === ReportType.INDIVIDUAL
        ? `${patient?.name} \u2014 COPD Risk Assessment`
        : type === ReportType.ALERT
          ? `${patient?.name} \u2014 ${patient?.latestRiskLevel?.toUpperCase()} Risk Alert`
          : type === ReportType.FOLLOWUP
            ? `${patient?.name} \u2014 Follow-up Report`
            : `Population Summary \u2014 ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;

    const report = this.reportsRepo.create({
      id: this.generateId(),
      patientId: patient?.id ?? 'POPULATION',
      patientName: patient?.name ?? 'Population',
      type,
      title,
      riskLevel: patient?.latestRiskLevel,
      generatedBy,
      status: ReportStatus.READY,
    });

    const saved = await this.reportsRepo.save(report);

    const outputDir = path.resolve(this.configService.get<string>('uploads.dir'), 'reports');
    const pdfPath = await this.reportPdfService.generatePatientReport(saved, patient, outputDir);
    saved.pdfPath = pdfPath;
    return this.reportsRepo.save(saved);
  }

  private generateId(): string {
    return `RPT-${Date.now()}`;
  }
}
