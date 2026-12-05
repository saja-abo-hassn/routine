import rateLimit from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { ApiError } from '../utils/api-error.js';

export interface AuthRateLimiterOptions {
  enabled?: boolean;
  windowMs?: number;
  loginMax?: number;
  signupMax?: number;
  resetMax?: number;
}

const passThrough: RequestHandler = (_request, _response, next) => next();

function buildLimiter(windowMs: number, max: number): RequestHandler {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(ApiError.tooManyRequests());
    },
  });
}

export interface AuthRateLimiters {
  loginLimiter: RequestHandler;
  signupLimiter: RequestHandler;
  passwordResetLimiter: RequestHandler;
}

export function createAuthRateLimiters(options: AuthRateLimiterOptions = {}): AuthRateLimiters {
  const enabled = options.enabled ?? true;
  if (!enabled) {
    return {
      loginLimiter: passThrough,
      signupLimiter: passThrough,
      passwordResetLimiter: passThrough,
    };
  }

  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  return {
    loginLimiter: buildLimiter(windowMs, options.loginMax ?? 10),
    signupLimiter: buildLimiter(60 * 60 * 1000, options.signupMax ?? 15),
    passwordResetLimiter: buildLimiter(windowMs, options.resetMax ?? 5),
  };
}
