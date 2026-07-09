import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Thrown whenever a prediction is requested from a model that is not yet
 * trained / not yet deployed behind AUDIO_MODEL_SERVICE_URL.
 *
 * Kept as a distinct exception type (rather than a generic 503) so the
 * frontend can reliably branch on `error.code === 'MODEL_NOT_READY'`.
 */
export class ModelNotReadyException extends HttpException {
  constructor(modelName: string, detail?: string) {
    super(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'MODEL_NOT_READY',
        message: `The ${modelName} model is not available yet.`,
        detail:
          detail ||
          `This endpoint is fully scaffolded (upload, storage, DB records, response contract) ` +
            `but no trained model is currently deployed behind it. Train the model and set ` +
            `AUDIO_MODEL_SERVICE_URL (or the local model path) to activate real predictions.`,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}
