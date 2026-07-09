import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PredictDto } from './dto/predict.dto';
import { PredictionsService } from './predictions.service';

@ApiTags('predictions')
@ApiBearerAuth()
@Controller('predictions')
export class PredictionsController {
  constructor(private readonly predictionsService: PredictionsService) {}

  @Post()
  @ApiOperation({
    summary:
      'Run a COPD risk prediction. mode="clinical" (default) uses the questionnaire-based model; ' +
      'mode="audio" analyzes a previously uploaded breathing-sound recording (503 until that model is trained).',
  })
  predict(@Body() dto: PredictDto) {
    return this.predictionsService.predict(dto);
  }

  @Get('history/:patientId')
  @ApiOperation({ summary: "Get a patient's prediction history" })
  history(@Param('patientId') patientId: string) {
    return this.predictionsService.getHistory(patientId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single prediction result by id' })
  findOne(@Param('id') id: string) {
    return this.predictionsService.findById(id);
  }
}
