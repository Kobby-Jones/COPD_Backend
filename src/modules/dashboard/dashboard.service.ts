import { Injectable } from '@nestjs/common';
import { RiskLevel } from 'src/common/enums';
import { PatientsService } from '../patients/patients.service';
import { PredictionsService } from '../predictions/predictions.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly patientsService: PatientsService,
    private readonly predictionsService: PredictionsService,
  ) {}

  async getStats() {
    const totalPatients = await this.patientsService.countAll();
    const highRiskPatients =
      (await this.patientsService.countByRiskLevel(RiskLevel.HIGH)) +
      (await this.patientsService.countByRiskLevel(RiskLevel.CRITICAL));
    const predictionsToday = await this.predictionsService.countToday();
    const predictionsYesterday = await this.predictionsService.countYesterday();
    const avgRiskScore = await this.patientsService.averageRiskScore();

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const patientsThisWeek = await this.patientsService.createdSince(oneWeekAgo);

    const riskDistribution = await this.patientsService.riskDistributionPercentages();

    return {
      totalPatients,
      highRiskPatients,
      predictionsToday,
      avgRiskScore,
      patientsThisWeek,
      predictionsYesterday,
      riskDistribution,
    };
  }

  async getTrends() {
    return this.predictionsService.trends(30);
  }

  async getRecentPredictions() {
    return this.patientsService.recent(5);
  }
}
