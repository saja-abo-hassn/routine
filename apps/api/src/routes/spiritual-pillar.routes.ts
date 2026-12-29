import {
  CreateAyahReflectionSchema,
  CreateQuranProgressSchema,
  DateKeySchema,
  EntityIdSchema,
  MonthKeySchema,
  UpdateAdhkarCounterSchema,
  UpdateAyahReflectionSchema,
  UpdateQuranProgressSchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createSpiritualPillarController } from '../controllers/spiritual-pillar.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { SpiritualService } from '../services/spiritual.service.js';

export interface SpiritualPillarRouterDeps {
  spiritualService: SpiritualService;
  authenticate: RequestHandler;
}

const IdParams = z.object({ id: EntityIdSchema });
const DateParams = z.object({ dateKey: DateKeySchema });
const QuranQuery = z.object({
  date: DateKeySchema.optional(),
  month: MonthKeySchema.optional(),
  dimension: z.enum(['read', 'memorized', 'understood']).optional(),
});
const ReflectionsQuery = z.object({
  favorite: z.enum(['true', 'false']).optional(),
});

export function createSpiritualPillarRouter(deps: SpiritualPillarRouterDeps): Router {
  const router = Router();
  const controller = createSpiritualPillarController(deps.spiritualService);

  router.use('/api/v1/pillars/spiritual', deps.authenticate);

  router.get('/api/v1/pillars/spiritual/adhkar/catalog', controller.getAdhkarCatalog);
  router.get(
    '/api/v1/pillars/spiritual/adhkar/:dateKey',
    validateRequest({ params: DateParams }),
    controller.getDailyAdhkar,
  );
  router.patch(
    '/api/v1/pillars/spiritual/adhkar/:dateKey',
    validateRequest({ params: DateParams, body: UpdateAdhkarCounterSchema }),
    controller.updateAdhkarCounter,
  );

  router.get(
    '/api/v1/pillars/spiritual/quran',
    validateRequest({ query: QuranQuery }),
    controller.listQuran,
  );
  router.post(
    '/api/v1/pillars/spiritual/quran',
    validateRequest({ body: CreateQuranProgressSchema }),
    controller.createQuran,
  );
  router.patch(
    '/api/v1/pillars/spiritual/quran/:id',
    validateRequest({ params: IdParams, body: UpdateQuranProgressSchema }),
    controller.updateQuran,
  );
  router.delete(
    '/api/v1/pillars/spiritual/quran/:id',
    validateRequest({ params: IdParams }),
    controller.deleteQuran,
  );

  router.get(
    '/api/v1/pillars/spiritual/reflections',
    validateRequest({ query: ReflectionsQuery }),
    controller.listReflections,
  );
  router.post(
    '/api/v1/pillars/spiritual/reflections',
    validateRequest({ body: CreateAyahReflectionSchema }),
    controller.createReflection,
  );
  router.patch(
    '/api/v1/pillars/spiritual/reflections/:id',
    validateRequest({ params: IdParams, body: UpdateAyahReflectionSchema }),
    controller.updateReflection,
  );
  router.delete(
    '/api/v1/pillars/spiritual/reflections/:id',
    validateRequest({ params: IdParams }),
    controller.deleteReflection,
  );

  return router;
}
