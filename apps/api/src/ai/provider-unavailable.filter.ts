import { ProviderUnavailableError } from '@jarvis/ai';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';

interface JsonResponse {
  status(code: number): { json(body: unknown): unknown };
}

@Catch(ProviderUnavailableError)
export class ProviderUnavailableFilter implements ExceptionFilter {
  catch(error: ProviderUnavailableError, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<JsonResponse>()
      .status(HttpStatus.BAD_REQUEST)
      .json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: error.message,
        error: 'Bad Request',
      });
  }
}
