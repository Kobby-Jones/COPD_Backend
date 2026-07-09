import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientsModule } from '../patients/patients.module';
import { RespiratoryAudioModule } from '../respiratory-audio/respiratory-audio.module';
import { ClinicalRiskEngine } from './engines/clinical-risk.engine';
import { Prediction } from './entities/prediction.entity';
import { PredictionsController } from './predictions.controller';
import { PredictionsService } from './predictions.service';

@Module({
  imports: [TypeOrmModule.forFeature([Prediction]), PatientsModule, RespiratoryAudioModule],
  controllers: [PredictionsController],
  providers: [PredictionsService, ClinicalRiskEngine],
  exports: [PredictionsService],
})
export class PredictionsModule {}
