import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { catchError } from 'rxjs/operators';
import * as fs from 'fs';
import { ModelNotReadyException } from 'src/common/exceptions/model-not-ready.exception';
import { RiskLevel, classifyRisk } from 'src/common/enums';
import { FeatureContribution, ShapExplanation } from '../../predictions/interfaces/prediction-result.interface';

export interface AudioInferenceResult {
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  baselineProbability: number;
  modelVersion: string;
  predictedClass?: string; // e.g. "crackles", "wheezes", "normal" per ICBHI label taxonomy
  featureContributions: FeatureContribution[];
  shapExplanation: ShapExplanation;
}

/**
 * Bridges to the (not-yet-trained) respiratory-sound classification model.
 *
 * Design: this backend does NOT train or host the audio model itself.
 * Audio ML models (trained on the ICBHI Respiratory Sound Database with
 * librosa/torchaudio feature extraction, CNN/CRNN classifiers, etc.) are
 * conventionally trained and served from a Python environment. Once that
 * model is trained, stand up a small inference microservice (FastAPI/Flask)
 * that accepts an audio file and returns a JSON prediction, then set
 * AUDIO_MODEL_SERVICE_URL to point at it — no other code in this backend
 * needs to change.
 *
 * Until then, every call cleanly fails with a 503 ModelNotReadyException so
 * the frontend can show a "model not available yet" state instead of a
 * broken/misleading result.
 */
@Injectable()
export class AudioInferenceService {
  private readonly logger = new Logger(AudioInferenceService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  isConfigured(): boolean {
    return !!this.configService.get<string>('audioModel.serviceUrl');
  }

  async predict(filePath: string, originalFilename: string): Promise<AudioInferenceResult> {
    const serviceUrl = this.configService.get<string>('audioModel.serviceUrl');

    if (!serviceUrl) {
      throw new ModelNotReadyException(
        'respiratory sound (ICBHI)',
        'No AUDIO_MODEL_SERVICE_URL is configured. Train the model on the Respiratory Sound Database, ' +
          'deploy it behind an inference endpoint, then set AUDIO_MODEL_SERVICE_URL in .env to enable this mode.',
      );
    }

    const timeout = this.configService.get<number>('audioModel.timeoutMs');
    const fileBuffer = fs.readFileSync(filePath);

    const form = new FormData();
    form.append('file', new Blob([fileBuffer]), originalFilename);

    const { data } = await firstValueFrom(
      this.httpService.post(serviceUrl, form, { timeout }).pipe(
        catchError((err) => {
          this.logger.error(`Audio model service call failed: ${err.message}`);
          throw new ModelNotReadyException(
            'respiratory sound (ICBHI)',
            `The configured inference service did not respond correctly: ${err.message}`,
          );
        }),
      ),
    );

    // Expected shape from the inference microservice. Adjust this mapping
    // once the real service contract is finalized.
    const probability: number = data.probability ?? data.riskProbability ?? 0.5;
    const riskScore = Math.max(1, Math.min(99, Math.round(probability * 100)));

    return {
      riskScore,
      riskLevel: classifyRisk(riskScore),
      confidence: data.confidence ?? 90,
      baselineProbability: data.baselineProbability ?? 20,
      modelVersion: data.modelVersion ?? this.configService.get<string>('audioModel.version'),
      predictedClass: data.predictedClass,
      featureContributions: data.featureContributions ?? [],
      shapExplanation: data.shapExplanation ?? { baseValue: 0.2, outputValue: probability, features: [] },
    };
  }
}
