import { Controller, Get, NotFoundException, Param, Post, Res, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import * as fs from 'fs';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { GenerateReportDto } from './dto/generate-report.dto';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @ApiOperation({ summary: 'List all generated reports' })
  findAll() {
    return this.reportsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get report metadata by id' })
  findOne(@Param('id') id: string) {
    return this.reportsService.findById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Generate a new report (individual, population, followup, or alert) as a PDF' })
  generate(@Body() dto: GenerateReportDto, @CurrentUser() user: AuthenticatedUser) {
    return this.reportsService.generate(dto.patientId, dto.type, user.name);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download the generated PDF for a report' })
  async download(@Param('id') id: string, @Res() res: Response) {
    const report = await this.reportsService.findById(id);
    if (!report.pdfPath || !fs.existsSync(report.pdfPath)) {
      throw new NotFoundException('PDF file not found for this report');
    }
    res.download(report.pdfPath, `${report.id}.pdf`);
  }
}
