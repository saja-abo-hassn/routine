import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from '../lib/logger.js';
import { ApiError } from '../utils/api-error.js';

interface MongoDuplicateError {
  code: number;
  keyPattern?: Record<string, unknown>;
}

function isMongoDuplicateError(error: unknown): error is MongoDuplicateError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 11000
  );
}

function isMongooseValidationOrCastError(error: unknown): error is { name: string; message: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    ((error as { name: unknown }).name === 'ValidationError' ||
      (error as { name: unknown }).name === 'CastError')
  );
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  void _next;

  if (error instanceof ApiError) {
    response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request could not be validated.',
        details: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (isMongoDuplicateError(error)) {
    response.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A record with this unique value already exists.',
      },
    });
    return;
  }

  if (isMongooseValidationOrCastError(error)) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid data format provided.',
      },
    });
    return;
  }

  logger.error({ err: error }, 'Unhandled API error');
  response.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
};
