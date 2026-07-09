import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { AudioRecordingStatus } from 'src/common/enums';
import { AudioRecording } from './entities/audio-recording.entity';
import { AudioInferenceService } from './inference/audio-inference.service';

@Injectable()
export class RespiratoryAudioService {
  constructor(
    @InjectRepository(AudioRecording)
    private readonly audioRepo: Repository<AudioRecording>,
    private readonly configService: ConfigService,
    private readonly audioInferenceService: AudioInferenceService,
  ) {}

  async saveUpload(
    file: Express.Multer.File,
    patientId: string | undefined,
    uploadedByUserId: string,
  ): Promise<AudioRecording> {
    const recording = this.audioRepo.create({
      patientId,
      originalFilename: file.originalname,
      storedFilename: file.filename,
      storagePath: file.path,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      status: AudioRecordingStatus.UPLOADED,
      recordedBy: uploadedByUserId,
    });
    return this.audioRepo.save(recording);
  }

  async findById(id: string): Promise<AudioRecording> {
    const recording = await this.audioRepo.findOne({ where: { id } });
    if (!recording) throw new NotFoundException(`Audio recording ${id} not found`);
    return recording;
  }

  async findAll(patientId?: string): Promise<AudioRecording[]> {
    return this.audioRepo.find({
      where: patientId ? { patientId } : {},
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Runs (or attempts to run) inference on a stored recording.
   * Marks the record's status appropriately either way so the frontend can
   * poll and reflect "analyzing" / "completed" / "failed" states.
   */
  async analyze(id: string) {
    const recording = await this.findById(id);
    recording.status = AudioRecordingStatus.ANALYZING;
    await this.audioRepo.save(recording);

    try {
      const result = await this.audioInferenceService.predict(
        recording.storagePath,
        recording.originalFilename,
      );
      recording.status = AudioRecordingStatus.COMPLETED;
      recording.errorMessage = undefined;
      await this.audioRepo.save(recording);
      return { recording, result };
    } catch (err) {
      recording.status = AudioRecordingStatus.FAILED;
      recording.errorMessage = err?.message ?? 'Unknown error during analysis';
      await this.audioRepo.save(recording);
      throw err;
    }
  }

  async remove(id: string): Promise<void> {
    const recording = await this.findById(id);
    if (fs.existsSync(recording.storagePath)) {
      fs.unlinkSync(recording.storagePath);
    }
    await this.audioRepo.remove(recording);
  }

  getUploadsDir(): string {
    const dir = path.resolve(this.configService.get<string>('uploads.dir'), 'audio');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  }
}
