import {
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  SignInRequestSchema,
  SignUpRequestSchema,
} from '@routine/shared';
import { Router } from 'express';
import { createAuthController, type AuthControllerOptions } from '../controllers/auth.controller.js';
import { createCookieCsrfGuard } from '../middleware/csrf.js';
import {
  createAuthRateLimiters,
  type AuthRateLimiterOptions,
} from '../middleware/rate-limiter.js';
import { validateRequest } from '../middleware/validate.js';
import type { AuthService } from '../services/auth.service.js';

export interface AuthRouterDeps {
  authService: AuthService;
  cookieOptions: AuthControllerOptions;
  webOrigin?: string | string[];
  rateLimiterOptions?: AuthRateLimiterOptions;
}

export function createAuthRouter(deps: AuthRouterDeps): Router {
  const router = Router();
  const controller = createAuthController(deps.authService, deps.cookieOptions);
  const limiters = createAuthRateLimiters(deps.rateLimiterOptions);
  const csrfGuard = createCookieCsrfGuard(deps.webOrigin ?? 'http://localhost:5173');

  router.post(
    '/api/v1/auth/signup',
    limiters.signupLimiter,
    validateRequest({ body: SignUpRequestSchema }),
    controller.signUp,
  );
  router.post(
    '/api/v1/auth/signin',
    limiters.loginLimiter,
    validateRequest({ body: SignInRequestSchema }),
    controller.signIn,
  );
  router.post('/api/v1/auth/refresh', limiters.refreshLimiter, csrfGuard, controller.refresh);
  router.post('/api/v1/auth/signout', limiters.refreshLimiter, csrfGuard, controller.signOut);
  router.post(
    '/api/v1/auth/forgot-password',
    limiters.passwordResetLimiter,
    validateRequest({ body: ForgotPasswordRequestSchema }),
    controller.forgotPassword,
  );
  router.post(
    '/api/v1/auth/reset-password',
    limiters.passwordResetLimiter,
    validateRequest({ body: ResetPasswordRequestSchema }),
    controller.resetPassword,
  );

  return router;
}
