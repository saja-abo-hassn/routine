import {
  CreateWeightLogSchema,
  CreateWorkoutLogSchema,
  DateKeySchema,
  EntityIdSchema,
  MonthKeySchema,
  UpdateWorkoutLogSchema,
  UpsertDailyMealsSchema,
  UpsertHealthProfileSchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createHealthPillarController } from '../controllers/health-pillar.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { HealthService } from '../services/health.service.js';

export interface HealthPillarRouterDeps {
  healthService: HealthService;
  authenticate: RequestHandler;
}

const IdParams = z.object({ id: EntityIdSchema });
const DateParams = z.object({ dateKey: DateKeySchema });
const MonthQuery = z.object({ month: MonthKeySchema.optional() });
const WorkoutsQuery = z.object({
  month: MonthKeySchema.optional(),
  weekOf: DateKeySchema.optional(),
});

export function createHealthPillarRouter(deps: HealthPillarRouterDeps): Router {
  const router = Router();
  const controller = createHealthPillarController(deps.healthService);

  router.use('/api/v1/pillars/health', deps.authenticate);

  router.get('/api/v1/pillars/health/profile', controller.getProfile);
  router.put(
    '/api/v1/pillars/health/profile',
    validateRequest({ body: UpsertHealthProfileSchema }),
    controller.upsertProfile,
  );

  router.get(
    '/api/v1/pillars/health/weights',
    validateRequest({ query: MonthQuery }),
    controller.getWeights,
  );
  router.post(
    '/api/v1/pillars/health/weights',
    validateRequest({ body: CreateWeightLogSchema }),
    controller.logWeight,
  );
  router.delete(
    '/api/v1/pillars/health/weights/:id',
    validateRequest({ params: IdParams }),
    controller.deleteWeight,
  );

  router.get(
    '/api/v1/pillars/health/meals/:dateKey',
    validateRequest({ params: DateParams }),
    controller.getMeals,
  );
  router.put(
    '/api/v1/pillars/health/meals/:dateKey',
    validateRequest({ params: DateParams, body: UpsertDailyMealsSchema }),
    controller.upsertMeals,
  );

  router.get(
    '/api/v1/pillars/health/workouts',
    validateRequest({ query: WorkoutsQuery }),
    controller.listWorkouts,
  );
  router.post(
    '/api/v1/pillars/health/workouts',
    validateRequest({ body: CreateWorkoutLogSchema }),
    controller.createWorkout,
  );
  router.patch(
    '/api/v1/pillars/health/workouts/:id',
    validateRequest({ params: IdParams, body: UpdateWorkoutLogSchema }),
    controller.updateWorkout,
  );
  router.delete(
    '/api/v1/pillars/health/workouts/:id',
    validateRequest({ params: IdParams }),
    controller.deleteWorkout,
  );

  return router;
}
