import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UploadAudioDto {
  @ApiPropertyOptional({ description: 'Link this recording to an existing patient' })
  @IsOptional()
  @IsString()
  patientId?: string;
}
