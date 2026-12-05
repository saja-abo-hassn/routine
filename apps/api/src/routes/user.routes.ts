import { UpdatePreferencesSchema } from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { createUserController } from '../controllers/user.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { UserService } from '../services/user.service.js';

export interface UserRouterDeps {
  userService: UserService;
  authenticate: RequestHandler;
}

export function createUserRouter(deps: UserRouterDeps): Router {
  const router = Router();
  const controller = createUserController(deps.userService);

  router.get('/api/v1/users/me', deps.authenticate, controller.getMe);
  router.patch(
    '/api/v1/users/me/preferences',
    deps.authenticate,
    validateRequest({ body: UpdatePreferencesSchema }),
    controller.updatePreferences,
  );

  return router;
}
