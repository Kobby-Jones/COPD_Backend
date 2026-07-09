import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Aggregate dashboard statistics' })
  getStats() {
    return this.dashboardService.getStats();
  }

  @Get('trends')
  @ApiOperation({ summary: '30-day prediction/high-risk trend series' })
  getTrends() {
    return this.dashboardService.getTrends();
  }

  @Get('recent-predictions')
  @ApiOperation({ summary: 'Most recently assessed patients' })
  getRecentPredictions() {
    return this.dashboardService.getRecentPredictions();
  }
}
