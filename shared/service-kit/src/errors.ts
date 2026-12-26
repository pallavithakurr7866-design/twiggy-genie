import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { ERROR_STATUS, type ErrorBody, type ErrorCode } from '@twiggy/contracts';
import type { Response } from 'express';
import { z } from 'zod';
import { currentRequestId } from './request-context.js';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
  }

  get status(): number {
    return ERROR_STATUS[this.code];
  }

  toBody(): ErrorBody {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      request_id: currentRequestId(),
    };
  }
}

/** Parses untrusted input, reporting which field was wrong. */
export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  const problems = result.error.issues.map((i) => `${i.path.join('.') || 'request'}: ${i.message}`);
  throw new AppError('VALIDATION_FAILED', `Check these fields. ${problems.join('; ')}`);
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof HttpException) {
    const status = error.getStatus();
    if (status === 404) return new AppError('NOT_FOUND', 'No such route.');
    if (status < 500) return new AppError('VALIDATION_FAILED', error.message);
  }
  // Express body-parser errors carry their own status.
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500)
    return new AppError('VALIDATION_FAILED', 'The request body could not be read.');
  return new AppError('INTERNAL', 'Something went wrong on our side. Try again.');
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('ErrorFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const error = toAppError(exception);
    if (error.code === 'INTERNAL') {
      this.logger.error(
        { request_id: currentRequestId(), error: String(exception) },
        (exception as Error)?.stack,
      );
    }
    const response = host.switchToHttp().getResponse<Response>();
    if (response.headersSent) return;
    response.status(error.status).json(error.toBody());
  }
}
