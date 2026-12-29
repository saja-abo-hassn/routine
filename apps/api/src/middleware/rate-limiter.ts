import rateLimit from 'express-rate-limit';
import type { Request, RequestHandler } from 'express';
import { ApiError } from '../utils/api-error.js';

export interface AuthRateLimiterOptions {
  enabled?: boolean;
  windowMs?: number;
  loginMax?: number;
  loginAccountMax?: number;
  signupMax?: number;
  resetMax?: number;
  refreshMax?: number;
}

export interface SocialRateLimiterOptions {
  enabled?: boolean;
  searchWindowMs?: number;
  searchMax?: number;
  friendRequestWindowMs?: number;
  friendRequestMax?: number;
  encouragementWindowMs?: number;
  encouragementMax?: number;
  profileUpdateWindowMs?: number;
  profileUpdateMax?: number;
}

const passThrough: RequestHandler = (_request, _response, next) => next();

function buildIpLimiter(
  windowMs: number,
  max: number,
  skipSuccessfulRequests = false,
): RequestHandler {
  return rateLimit({
    windowMs,
    max,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(ApiError.tooManyRequests());
    },
  });
}

function buildKeyedLimiter(
  windowMs: number,
  max: number,
  resolveKey: (request: Request) => string | null,
  skipSuccessfulRequests = false,
): RequestHandler {
  return rateLimit({
    windowMs,
    max,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: { xForwardedForHeader: false, default: false },
    keyGenerator: (request) => resolveKey(request) ?? 'anonymous',
    skip: (request) => resolveKey(request) === null,
    handler: (_request, _response, next) => {
      next(ApiError.tooManyRequests());
    },
  });
}

function chainMiddlewares(first: RequestHandler, second: RequestHandler): RequestHandler {
  return (request, response, next) => {
    first(request, response, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      second(request, response, next);
    });
  };
}

export interface AuthRateLimiters {
  loginLimiter: RequestHandler;
  signupLimiter: RequestHandler;
  passwordResetLimiter: RequestHandler;
  refreshLimiter: RequestHandler;
}

export function createAuthRateLimiters(options: AuthRateLimiterOptions = {}): AuthRateLimiters {
  const enabled = options.enabled ?? true;
  if (!enabled) {
    return {
      loginLimiter: passThrough,
      signupLimiter: passThrough,
      passwordResetLimiter: passThrough,
      refreshLimiter: passThrough,
    };
  }

  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  const ipLoginLimiter = buildIpLimiter(windowMs, options.loginMax ?? 10, true);
  const accountLoginLimiter = buildKeyedLimiter(
    windowMs,
    options.loginAccountMax ?? options.loginMax ?? 8,
    (request) => {
      const rawEmail = (request.body as { email?: unknown } | undefined)?.email;
      return typeof rawEmail === 'string' && rawEmail.trim().length > 0
        ? `acct:${rawEmail.trim().toLowerCase()}`
        : null;
    },
    true,
  );

  return {
    loginLimiter: chainMiddlewares(ipLoginLimiter, accountLoginLimiter),
    signupLimiter: buildIpLimiter(60 * 60 * 1000, options.signupMax ?? 15),
    passwordResetLimiter: buildIpLimiter(windowMs, options.resetMax ?? 5),
    refreshLimiter: buildIpLimiter(windowMs, options.refreshMax ?? 60),
  };
}

export interface SocialRateLimiters {
  usernameSearchLimiter: RequestHandler;
  friendRequestLimiter: RequestHandler;
  encouragementLimiter: RequestHandler;
  profileUpdateLimiter: RequestHandler;
}

export function createSocialRateLimiters(
  options: SocialRateLimiterOptions = {},
): SocialRateLimiters {
  const enabled = options.enabled ?? true;
  if (!enabled) {
    return {
      usernameSearchLimiter: passThrough,
      friendRequestLimiter: passThrough,
      encouragementLimiter: passThrough,
      profileUpdateLimiter: passThrough,
    };
  }

  const userKey = (prefix: string) => (request: Request) =>
    request.auth?.userId ? `${prefix}:${request.auth.userId}` : `${prefix}:ip:${request.ip ?? 'unknown'}`;

  return {
    usernameSearchLimiter: buildKeyedLimiter(
      options.searchWindowMs ?? 60 * 1000,
      options.searchMax ?? 30,
      userKey('uname-search'),
    ),
    friendRequestLimiter: buildKeyedLimiter(
      options.friendRequestWindowMs ?? 15 * 60 * 1000,
      options.friendRequestMax ?? 20,
      userKey('friend-req'),
    ),
    encouragementLimiter: buildKeyedLimiter(
      options.encouragementWindowMs ?? 15 * 60 * 1000,
      options.encouragementMax ?? 25,
      userKey('encourage'),
    ),
    profileUpdateLimiter: buildKeyedLimiter(
      options.profileUpdateWindowMs ?? 15 * 60 * 1000,
      options.profileUpdateMax ?? 15,
      userKey('profile-upd'),
    ),
  };
}
