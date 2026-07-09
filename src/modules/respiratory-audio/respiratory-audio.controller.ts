import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuid } from 'uuid';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { RespiratoryAudioService } from './respiratory-audio.service';

const ALLOWED_MIME_TYPES = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/ogg',
  'audio/webm',
  'audio/flac',
]);

const uploadDir = path.resolve(process.env.UPLOADS_DIR || 'uploads', 'audio');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

@ApiTags('respiratory-audio')
@ApiBearerAuth()
@Controller('respiratory-audio')
export class RespiratoryAudioController {
  constructor(private readonly audioService: RespiratoryAudioService) {}

  @Post('upload')
  @ApiOperation({
    summary:
      'Upload a breathing-sound recording captured on-device (second detection mode: model trained on the ' +
      'Respiratory Sound Database). Stores the file and creates a record; call POST /:id/analyze to run inference.',
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDir,
        filename: (_req, file, cb) => {
          const ext = path.extname(file.originalname) || '.wav';
          cb(null, `${uuid()}${ext}`);
        },
      }),
      limits: { fileSize: (parseInt(process.env.MAX_AUDIO_FILE_SIZE_MB || '25', 10)) * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
          return cb(new BadRequestException(`Unsupported audio type: ${file.mimetype}`), false);
        }
        cb(null, true);
      },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('patientId') patientId: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) throw new BadRequestException('An audio file is required (multipart field "file")');
    return this.audioService.saveUpload(file, patientId, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List uploaded recordings, optionally filtered by patient' })
  findAll(@Query('patientId') patientId?: string) {
    return this.audioService.findAll(patientId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single recording and its status' })
  findOne(@Param('id') id: string) {
    return this.audioService.findById(id);
  }

  @Post(':id/analyze')
  @ApiOperation({
    summary:
      'Run inference on a stored recording. Returns 503 with a clear "model not trained" message until ' +
      'AUDIO_MODEL_SERVICE_URL is configured with a deployed, trained model.',
  })
  analyze(@Param('id') id: string) {
    return this.audioService.analyze(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a recording and its stored file' })
  remove(@Param('id') id: string) {
    return this.audioService.remove(id);
  }
}
