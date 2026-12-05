import {
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  SignInRequestSchema,
  SignUpRequestSchema,
} from '@routine/shared';
import { Router } from 'express';
import { createAuthController, type AuthControllerOptions } from '../controllers/auth.controller.js';
import {
  createAuthRateLimiters,
  type AuthRateLimiterOptions,
} from '../middleware/rate-limiter.js';
import { validateRequest } from '../middleware/validate.js';
import type { AuthService } from '../services/auth.service.js';

export interface AuthRouterDeps {
  authService: AuthService;
  cookieOptions: AuthControllerOptions;
  rateLimiterOptions?: AuthRateLimiterOptions;
}

export function createAuthRouter(deps: AuthRouterDeps): Router {
  const router = Router();
  const controller = createAuthController(deps.authService, deps.cookieOptions);
  const limiters = createAuthRateLimiters(deps.rateLimiterOptions);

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
  router.post('/api/v1/auth/refresh', controller.refresh);
  router.post('/api/v1/auth/signout', controller.signOut);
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
