import { MonthKeySchema } from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createStreakController } from '../controllers/streak.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { UserRepository } from '../repositories/auth.repository.js';
import type { StreakService } from '../services/streak.service.js';

export interface StreakRouterDeps {
  streakService: StreakService;
  userRepo: Pick<UserRepository, 'findById'>;
  authenticate: RequestHandler;
}

const MonthParams = z.object({ monthKey: MonthKeySchema });

export function createStreakRouter(deps: StreakRouterDeps): Router {
  const router = Router();
  const controller = createStreakController(deps.streakService, deps.userRepo);

  router.use('/api/v1/streaks', deps.authenticate);

  router.get('/api/v1/streaks/months', controller.listMonths);
  router.get('/api/v1/streaks/current', controller.getCurrentMonth);
  router.get(
    '/api/v1/streaks/:monthKey',
    validateRequest({ params: MonthParams }),
    controller.getMonth,
  );

  return router;
}
