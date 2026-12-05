import type { Request } from 'express';
import { ApiError } from './api-error.js';

export function requireAuthUserId(request: Request): string {
  if (!request.auth?.userId) {
    throw ApiError.unauthorized();
  }
  return request.auth.userId;
}

export function getValidatedQuery<T>(request: Request): T {
  return (request.validated?.query ?? request.query) as T;
}

export function getValidatedParams<T>(request: Request): T {
  return (request.validated?.params ?? request.params) as T;
}
