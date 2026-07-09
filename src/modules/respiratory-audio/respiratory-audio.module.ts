import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AudioRecording } from './entities/audio-recording.entity';
import { AudioInferenceService } from './inference/audio-inference.service';
import { RespiratoryAudioController } from './respiratory-audio.controller';
import { RespiratoryAudioService } from './respiratory-audio.service';

@Module({
  imports: [TypeOrmModule.forFeature([AudioRecording]), HttpModule],
  controllers: [RespiratoryAudioController],
  providers: [RespiratoryAudioService, AudioInferenceService],
  exports: [RespiratoryAudioService, AudioInferenceService],
})
export class RespiratoryAudioModule {}
