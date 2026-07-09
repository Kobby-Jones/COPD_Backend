import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Sex, SmokingStatus } from 'src/common/enums';

export class PredictDto {
  @ApiPropertyOptional({ description: 'If provided, links this prediction to an existing patient and updates their latest risk.' })
  @IsOptional()
  @IsString()
  patientId?: string;

  @ApiProperty({ example: 'Robert Chen' })
  @IsString()
  name: string;

  @ApiProperty({ example: 62 })
  @IsNumber()
  @Min(0)
  @Max(130)
  age: number;

  @ApiProperty({ enum: Sex })
  @IsEnum(Sex)
  sex: Sex;

  @ApiProperty({ example: 27.4 })
  @IsNumber()
  @Min(5)
  @Max(100)
  bmi: number;

  @ApiProperty({ enum: SmokingStatus })
  @IsEnum(SmokingStatus)
  smokingStatus: SmokingStatus;

  @ApiProperty({ example: 35 })
  @IsNumber()
  @Min(0)
  @Max(200)
  packYears: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  biomassExposure: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  occupationalDust: boolean;

  @ApiProperty({ example: 2, minimum: 0, maximum: 4 })
  @IsInt()
  @Min(0)
  @Max(4)
  dyspnoeaGrade: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  chronicCough: boolean;

  @ApiProperty({ example: false })
  @IsBoolean()
  sputumProduction: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  wheezingHistory: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  cardiovascularDisease: boolean;

  @ApiProperty({ example: false })
  @IsBoolean()
  diabetesMellitus: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  priorRespiratoryInfection: boolean;

  @ApiPropertyOptional({ example: 68 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(150)
  fev1Predicted?: number;

  @ApiPropertyOptional({
    enum: ['clinical', 'audio'],
    default: 'clinical',
    description: 'Which detection mode produced/should produce this prediction.',
  })
  @IsOptional()
  @IsIn(['clinical', 'audio'])
  mode?: 'clinical' | 'audio';

  @ApiPropertyOptional({ description: 'Required when mode="audio": id of a previously uploaded AudioRecording.' })
  @IsOptional()
  @IsString()
  audioRecordingId?: string;
}
