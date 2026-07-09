import { Module } from '@nestjs/common';
import { PatientsModule } from '../patients/patients.module';
import { PredictionsModule } from '../predictions/predictions.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [PatientsModule, PredictionsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
