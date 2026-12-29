import {
  UpdatePreferencesSchema,
  UpdateProfileSchema,
  UsernameAvailabilityQuerySchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { createUserController } from '../controllers/user.controller.js';
import {
  createSocialRateLimiters,
  type SocialRateLimiterOptions,
} from '../middleware/rate-limiter.js';
import { validateRequest } from '../middleware/validate.js';
import type { UserService } from '../services/user.service.js';

export interface UserRouterDeps {
  userService: UserService;
  authenticate: RequestHandler;
  rateLimiterOptions?: SocialRateLimiterOptions;
}

export function createUserRouter(deps: UserRouterDeps): Router {
  const router = Router();
  const controller = createUserController(deps.userService);
  const limiters = createSocialRateLimiters(deps.rateLimiterOptions);

  router.get('/api/v1/users/me', deps.authenticate, controller.getMe);
  router.get(
    '/api/v1/users/username-available',
    deps.authenticate,
    limiters.usernameSearchLimiter,
    validateRequest({ query: UsernameAvailabilityQuerySchema }),
    controller.checkUsernameAvailable,
  );
  router.patch(
    '/api/v1/users/me/preferences',
    deps.authenticate,
    limiters.profileUpdateLimiter,
    validateRequest({ body: UpdatePreferencesSchema }),
    controller.updatePreferences,
  );
  router.patch(
    '/api/v1/users/me/profile',
    deps.authenticate,
    limiters.profileUpdateLimiter,
    validateRequest({ body: UpdateProfileSchema }),
    controller.updateProfile,
  );

  return router;
}
