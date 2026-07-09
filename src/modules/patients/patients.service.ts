import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RiskLevel } from 'src/common/enums';
import { Patient } from './entities/patient.entity';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueryPatientDto } from './dto/query-patient.dto';

@Injectable()
export class PatientsService {
  constructor(@InjectRepository(Patient) private readonly patientsRepo: Repository<Patient>) {}

  async findAll(query: QueryPatientDto): Promise<{ patients: Patient[]; total: number }> {
    const qb = this.patientsRepo.createQueryBuilder('patient');

    if (query.search) {
      qb.andWhere(
        '(LOWER(patient.name) LIKE :search OR LOWER(patient.id) LIKE :search OR LOWER(patient.department) LIKE :search)',
        { search: `%${query.search.toLowerCase()}%` },
      );
    }
    if (query.riskLevel && query.riskLevel !== 'all') {
      qb.andWhere('patient.latestRiskLevel = :riskLevel', { riskLevel: query.riskLevel });
    }
    if (query.sex && query.sex !== 'all') {
      qb.andWhere('patient.sex = :sex', { sex: query.sex });
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;

    qb.orderBy('patient.lastAssessment', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [patients, total] = await qb.getManyAndCount();
    return { patients, total };
  }

  async findById(id: string): Promise<Patient> {
    const patient = await this.patientsRepo.findOne({ where: { id } });
    if (!patient) throw new NotFoundException(`Patient ${id} not found`);
    return patient;
  }

  async create(dto: CreatePatientDto): Promise<Patient> {
    const patient = this.patientsRepo.create({
      ...dto,
      id: this.generateId(),
      latestRiskLevel: RiskLevel.LOW,
      latestRiskScore: 0,
      lastAssessment: new Date(),
    });
    return this.patientsRepo.save(patient);
  }

  async update(id: string, dto: UpdatePatientDto): Promise<Patient> {
    const patient = await this.findById(id);
    Object.assign(patient, dto);
    return this.patientsRepo.save(patient);
  }

  async remove(id: string): Promise<void> {
    const patient = await this.findById(id);
    await this.patientsRepo.remove(patient);
  }

  /** Called by the predictions module after a new prediction is generated. */
  async applyLatestRisk(id: string, riskScore: number, riskLevel: RiskLevel): Promise<void> {
    await this.patientsRepo.update(id, {
      latestRiskScore: riskScore,
      latestRiskLevel: riskLevel,
      lastAssessment: new Date(),
    });
  }

  async recent(limit = 5): Promise<Patient[]> {
    return this.patientsRepo.find({ order: { lastAssessment: 'DESC' }, take: limit });
  }

  async countAll(): Promise<number> {
    return this.patientsRepo.count();
  }

  async countByRiskLevel(level: RiskLevel): Promise<number> {
    return this.patientsRepo.count({ where: { latestRiskLevel: level } });
  }

  async averageRiskScore(): Promise<number> {
    const { avg } = await this.patientsRepo
      .createQueryBuilder('patient')
      .select('AVG(patient.latestRiskScore)', 'avg')
      .getRawOne<{ avg: string }>();
    return avg ? parseFloat(parseFloat(avg).toFixed(1)) : 0;
  }

  async riskDistributionPercentages(): Promise<Record<RiskLevel, number>> {
    const total = await this.countAll();
    const levels = [RiskLevel.LOW, RiskLevel.MODERATE, RiskLevel.HIGH, RiskLevel.CRITICAL];
    const result = {} as Record<RiskLevel, number>;
    for (const level of levels) {
      const count = await this.countByRiskLevel(level);
      result[level] = total > 0 ? Math.round((count / total) * 100) : 0;
    }
    return result;
  }

  async createdSince(date: Date): Promise<number> {
    return this.patientsRepo
      .createQueryBuilder('patient')
      .where('patient.createdAt >= :date', { date })
      .getCount();
  }

  async ageDistribution(): Promise<{ ageGroup: string; count: number; percentage: number }[]> {
    const buckets = [
      { label: '18–39', min: 18, max: 39 },
      { label: '40–49', min: 40, max: 49 },
      { label: '50–59', min: 50, max: 59 },
      { label: '60–69', min: 60, max: 69 },
      { label: '70–79', min: 70, max: 79 },
      { label: '80+', min: 80, max: 200 },
    ];
    const total = await this.countAll();
    const result = [];
    for (const bucket of buckets) {
      const count = await this.patientsRepo
        .createQueryBuilder('patient')
        .where('patient.age >= :min AND patient.age <= :max', { min: bucket.min, max: bucket.max })
        .getCount();
      if (count === 0 && total === 0) continue;
      result.push({
        ageGroup: bucket.label,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      });
    }
    return result.filter((r) => r.count > 0);
  }

  async smokingImpact(): Promise<
    { status: string; copdPrevalence: number; avgRiskScore: number }[]
  > {
    const statuses: { key: 'never' | 'former' | 'current'; label: string }[] = [
      { key: 'never', label: 'Never Smoked' },
      { key: 'former', label: 'Former Smoker' },
      { key: 'current', label: 'Current Smoker' },
    ];
    const result = [];
    for (const status of statuses) {
      const patients = await this.patientsRepo.find({ where: { smokingStatus: status.key as any } });
      const total = patients.length;
      const atRisk = patients.filter(
        (p) => p.latestRiskLevel === RiskLevel.HIGH || p.latestRiskLevel === RiskLevel.CRITICAL,
      ).length;
      const avgRiskScore = total
        ? Math.round(patients.reduce((sum, p) => sum + p.latestRiskScore, 0) / total)
        : 0;
      result.push({
        status: status.label,
        copdPrevalence: total ? Math.round((atRisk / total) * 100) : 0,
        avgRiskScore,
      });
    }
    return result;
  }

  async genderDistribution(): Promise<{ gender: string; percentage: number }[]> {
    const total = await this.countAll();
    if (total === 0) return [];
    const male = await this.patientsRepo.count({ where: { sex: 'male' as any } });
    const female = await this.patientsRepo.count({ where: { sex: 'female' as any } });
    const other = total - male - female;
    const result = [
      { gender: 'Male', percentage: Math.round((male / total) * 100) },
      { gender: 'Female', percentage: Math.round((female / total) * 100) },
    ];
    if (other > 0) result.push({ gender: 'Other', percentage: Math.round((other / total) * 100) });
    return result;
  }

  private generateId(): string {
    const year = new Date().getFullYear();
    const suffix = Math.floor(1000 + Math.random() * 9000);
    return `PT-${year}-${Date.now().toString().slice(-4)}${suffix.toString().slice(-2)}`;
  }
}
