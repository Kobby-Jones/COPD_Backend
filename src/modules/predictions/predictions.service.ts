import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetectionMode } from 'src/common/enums';
import { PatientsService } from '../patients/patients.service';
import { RespiratoryAudioService } from '../respiratory-audio/respiratory-audio.service';
import { PredictDto } from './dto/predict.dto';
import { ClinicalRiskEngine } from './engines/clinical-risk.engine';
import { Prediction } from './entities/prediction.entity';

@Injectable()
export class PredictionsService {
  constructor(
    @InjectRepository(Prediction) private readonly predictionsRepo: Repository<Prediction>,
    private readonly clinicalRiskEngine: ClinicalRiskEngine,
    private readonly patientsService: PatientsService,
    private readonly respiratoryAudioService: RespiratoryAudioService,
    private readonly configService: ConfigService,
  ) {}

  async predict(dto: PredictDto) {
    const mode: DetectionMode = dto.mode === 'audio' ? DetectionMode.AUDIO : DetectionMode.CLINICAL;

    if (mode === DetectionMode.AUDIO) {
      return this.predictFromAudio(dto);
    }
    return this.predictFromClinicalData(dto);
  }

  private async predictFromClinicalData(dto: PredictDto) {
    const modelVersion = this.configService.get<string>('clinicalModel.version');
    const engineOutput = this.clinicalRiskEngine.run(dto, modelVersion);

    const prediction = this.predictionsRepo.create({
      id: this.generateId('PRED'),
      patientId: dto.patientId ?? null,
      patientName: dto.name,
      detectionMode: DetectionMode.CLINICAL,
      riskScore: engineOutput.riskScore,
      riskLevel: engineOutput.riskLevel,
      confidence: engineOutput.confidence,
      baselineProbability: engineOutput.baselineProbability,
      modelVersion,
      featureContributions: engineOutput.featureContributions,
      clinicalRecommendations: engineOutput.clinicalRecommendations,
      shapExplanation: engineOutput.shapExplanation,
      inputSnapshot: dto as unknown as Record<string, any>,
    });

    if (dto.patientId) {
      // Ensure the patient exists before linking (throws 404 if not).
      await this.patientsService.findById(dto.patientId);
    }

    const saved = await this.predictionsRepo.save(prediction);

    if (dto.patientId) {
      await this.patientsService.applyLatestRisk(dto.patientId, engineOutput.riskScore, engineOutput.riskLevel);
    }

    return this.toResponseShape(saved);
  }

  private async predictFromAudio(dto: PredictDto) {
    if (!dto.audioRecordingId) {
      throw new BadRequestException('audioRecordingId is required when mode="audio"');
    }

    // This will throw a 503 ModelNotReadyException until a trained model is
    // deployed behind AUDIO_MODEL_SERVICE_URL — by design, not a bug.
    const { result } = await this.respiratoryAudioService.analyze(dto.audioRecordingId);

    const prediction = this.predictionsRepo.create({
      id: this.generateId('PRED'),
      patientId: dto.patientId ?? null,
      patientName: dto.name,
      detectionMode: DetectionMode.AUDIO,
      riskScore: result.riskScore,
      riskLevel: result.riskLevel,
      confidence: result.confidence,
      baselineProbability: result.baselineProbability,
      modelVersion: result.modelVersion,
      audioRecordingId: dto.audioRecordingId,
      featureContributions: result.featureContributions,
      clinicalRecommendations: [],
      shapExplanation: result.shapExplanation,
      inputSnapshot: { predictedClass: result.predictedClass },
    });

    if (dto.patientId) {
      await this.patientsService.findById(dto.patientId);
    }

    const saved = await this.predictionsRepo.save(prediction);

    if (dto.patientId) {
      await this.patientsService.applyLatestRisk(dto.patientId, result.riskScore, result.riskLevel);
    }

    return this.toResponseShape(saved);
  }

  async getHistory(patientId: string) {
    const predictions = await this.predictionsRepo.find({
      where: { patientId },
      order: { generatedAt: 'DESC' },
    });
    return predictions.map((p) => this.toResponseShape(p));
  }

  async findById(id: string) {
    const prediction = await this.predictionsRepo.findOne({ where: { id } });
    if (!prediction) throw new NotFoundException(`Prediction ${id} not found`);
    return this.toResponseShape(prediction);
  }

  async countToday(): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return this.predictionsRepo
      .createQueryBuilder('prediction')
      .where('prediction.generatedAt >= :start', { start: startOfDay })
      .getCount();
  }

  async countYesterday(): Promise<number> {
    const startOfYesterday = new Date();
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    startOfYesterday.setHours(0, 0, 0, 0);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return this.predictionsRepo
      .createQueryBuilder('prediction')
      .where('prediction.generatedAt >= :start AND prediction.generatedAt < :end', {
        start: startOfYesterday,
        end: startOfToday,
      })
      .getCount();
  }

  async trends(days = 30): Promise<{ date: string; predictions: number; highRisk: number }[]> {
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);

    const rows = await this.predictionsRepo
      .createQueryBuilder('prediction')
      .where('prediction.generatedAt >= :since', { since })
      .getMany();

    const buckets = new Map<string, { predictions: number; highRisk: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, { predictions: 0, highRisk: 0 });
    }

    for (const row of rows) {
      const key = new Date(row.generatedAt).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.predictions += 1;
      if (row.riskLevel === 'high' || row.riskLevel === 'critical') bucket.highRisk += 1;
    }

    return Array.from(buckets.entries()).map(([date, v]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      predictions: v.predictions,
      highRisk: v.highRisk,
    }));
  }

  private toResponseShape(prediction: Prediction) {
    return {
      id: prediction.id,
      patientId: prediction.patientId,
      patientName: prediction.patientName,
      riskScore: prediction.riskScore,
      riskLevel: prediction.riskLevel,
      confidence: prediction.confidence,
      baselineProbability: prediction.baselineProbability,
      modelVersion: prediction.modelVersion,
      generatedAt:
        prediction.generatedAt instanceof Date
          ? prediction.generatedAt.toISOString()
          : prediction.generatedAt,
      detectionMode: prediction.detectionMode,
      featureContributions: prediction.featureContributions,
      clinicalRecommendations: prediction.clinicalRecommendations,
      shapExplanation: prediction.shapExplanation,
    };
  }

  private generateId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }
}
