import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';
import { ReportType } from 'src/common/enums';

export class GenerateReportDto {
  @ApiProperty({ example: 'PT-2026-0847', description: 'Use "POPULATION" for population-level reports' })
  @IsString()
  patientId: string;

  @ApiProperty({ enum: ReportType })
  @IsEnum(ReportType)
  type: ReportType;
}
