import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('model-metrics')
  @ApiOperation({ summary: 'Validation metrics for the active clinical model' })
  getModelMetrics() {
    return this.analyticsService.getModelMetrics();
  }

  @Get('feature-importance')
  @ApiOperation({ summary: 'Global feature importance ranking' })
  getFeatureImportance() {
    return this.analyticsService.getFeatureImportance();
  }

  @Get('age-distribution')
  @ApiOperation({ summary: 'Patient age-bucket distribution' })
  getAgeDistribution() {
    return this.analyticsService.getAgeDistribution();
  }

  @Get('smoking-impact')
  @ApiOperation({ summary: 'COPD prevalence and average risk by smoking status' })
  getSmokingImpact() {
    return this.analyticsService.getSmokingImpact();
  }

  @Get('gender-distribution')
  @ApiOperation({ summary: 'Patient gender distribution' })
  getGenderDistribution() {
    return this.analyticsService.getGenderDistribution();
  }
}
