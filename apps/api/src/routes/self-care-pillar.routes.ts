import {
  CareCategorySchema,
  CreateCareRoutineSchema,
  DateKeySchema,
  EntityIdSchema,
  LogWaterIntakeSchema,
  ToggleCareStepSchema,
  UpdateCareRoutineSchema,
  UpdateWaterSettingsSchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createSelfCarePillarController } from '../controllers/self-care-pillar.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { SelfCareService } from '../services/self-care.service.js';

export interface SelfCarePillarRouterDeps {
  selfCareService: SelfCareService;
  authenticate: RequestHandler;
}

const IdParams = z.object({ id: EntityIdSchema });
const DateParams = z.object({ dateKey: DateKeySchema });
const CategoryQuery = z.object({ category: CareCategorySchema.optional() });

export function createSelfCarePillarRouter(deps: SelfCarePillarRouterDeps): Router {
  const router = Router();
  const controller = createSelfCarePillarController(deps.selfCareService);

  router.use('/api/v1/pillars/self-care', deps.authenticate);

  router.get(
    '/api/v1/pillars/self-care/routines',
    validateRequest({ query: CategoryQuery }),
    controller.listRoutines,
  );
  router.post(
    '/api/v1/pillars/self-care/routines',
    validateRequest({ body: CreateCareRoutineSchema }),
    controller.createRoutine,
  );
  router.patch(
    '/api/v1/pillars/self-care/routines/:id',
    validateRequest({ params: IdParams, body: UpdateCareRoutineSchema }),
    controller.updateRoutine,
  );
  router.delete(
    '/api/v1/pillars/self-care/routines/:id',
    validateRequest({ params: IdParams }),
    controller.deleteRoutine,
  );

  router.get(
    '/api/v1/pillars/self-care/logs/:dateKey',
    validateRequest({ params: DateParams }),
    controller.getDailyLogs,
  );
  router.post(
    '/api/v1/pillars/self-care/logs/:dateKey/toggle',
    validateRequest({ params: DateParams, body: ToggleCareStepSchema }),
    controller.toggleDailyStep,
  );

  router.get(
    '/api/v1/pillars/self-care/water/:dateKey',
    validateRequest({ params: DateParams }),
    controller.getWater,
  );
  router.post(
    '/api/v1/pillars/self-care/water/:dateKey',
    validateRequest({ params: DateParams, body: LogWaterIntakeSchema }),
    controller.logWater,
  );
  router.patch(
    '/api/v1/pillars/self-care/water/:dateKey',
    validateRequest({ params: DateParams, body: UpdateWaterSettingsSchema }),
    controller.updateWater,
  );

  return router;
}
