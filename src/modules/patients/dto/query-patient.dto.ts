import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class QueryPatientDto {
  @ApiPropertyOptional({ description: 'Free-text search across name, id, department' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ['all', 'low', 'moderate', 'high', 'critical'] })
  @IsOptional()
  @IsIn(['all', 'low', 'moderate', 'high', 'critical'])
  riskLevel?: string;

  @ApiPropertyOptional({ enum: ['all', 'male', 'female', 'other'] })
  @IsOptional()
  @IsIn(['all', 'male', 'female', 'other'])
  sex?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 10;
}
