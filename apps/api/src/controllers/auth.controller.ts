import type {
  ForgotPasswordRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignUpRequest,
} from '@routine/shared';
import type { CookieOptions, RequestHandler, Response } from 'express';
import type { AuthService } from '../services/auth.service.js';

export const REFRESH_COOKIE_NAME = 'routine_refresh_token';

function buildRefreshCookieOptions(
  isProduction: boolean,
  refreshExpiresDays: number,
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/api/v1/auth',
    maxAge: refreshExpiresDays * 24 * 60 * 60 * 1000,
  };
}

function clearRefreshCookie(response: Response, isProduction: boolean) {
  response.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/api/v1/auth',
  });
}

export interface AuthControllerOptions {
  isProduction: boolean;
  refreshExpiresDays: number;
}

export interface AuthController {
  signUp: RequestHandler;
  signIn: RequestHandler;
  refresh: RequestHandler;
  signOut: RequestHandler;
  forgotPassword: RequestHandler;
  resetPassword: RequestHandler;
}

export function createAuthController(
  authService: AuthService,
  options: AuthControllerOptions,
): AuthController {
  const cookieOptions = buildRefreshCookieOptions(
    options.isProduction,
    options.refreshExpiresDays,
  );

  const signUp: RequestHandler = async (request, response, next) => {
    try {
      const session = await authService.signUp(request.body as SignUpRequest, {
        userAgent: request.get('user-agent') ?? null,
      });
      response.cookie(REFRESH_COOKIE_NAME, session.refreshToken, cookieOptions);
      response.status(201).json({
        user: session.user,
        accessToken: session.accessToken,
      });
    } catch (error) {
      next(error);
    }
  };

  const signIn: RequestHandler = async (request, response, next) => {
    try {
      const session = await authService.signIn(request.body as SignInRequest, {
        userAgent: request.get('user-agent') ?? null,
      });
      response.cookie(REFRESH_COOKIE_NAME, session.refreshToken, cookieOptions);
      response.status(200).json({
        user: session.user,
        accessToken: session.accessToken,
      });
    } catch (error) {
      next(error);
    }
  };

  const refresh: RequestHandler = async (request, response, next) => {
    try {
      const rawToken = request.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
      const session = await authService.refreshSession(rawToken, {
        userAgent: request.get('user-agent') ?? null,
      });
      response.cookie(REFRESH_COOKIE_NAME, session.refreshToken, cookieOptions);
      response.status(200).json({
        user: session.user,
        accessToken: session.accessToken,
      });
    } catch (error) {
      clearRefreshCookie(response, options.isProduction);
      next(error);
    }
  };

  const signOut: RequestHandler = async (request, response, next) => {
    try {
      const rawToken = request.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
      await authService.signOut(rawToken);
      clearRefreshCookie(response, options.isProduction);
      response.status(200).json({ message: 'Signed out successfully.' });
    } catch (error) {
      next(error);
    }
  };

  const forgotPassword: RequestHandler = async (request, response, next) => {
    try {
      const result = await authService.forgotPassword(request.body as ForgotPasswordRequest);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const resetPassword: RequestHandler = async (request, response, next) => {
    try {
      const result = await authService.resetPassword(request.body as ResetPasswordRequest);
      clearRefreshCookie(response, options.isProduction);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  return {
    signUp,
    signIn,
    refresh,
    signOut,
    forgotPassword,
    resetPassword,
  };
}
