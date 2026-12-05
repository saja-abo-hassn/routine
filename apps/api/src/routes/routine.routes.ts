import {
  CreateRoutineBlockSchema,
  DateKeySchema,
  EntityIdSchema,
  ToggleRoutineBlockSchema,
  UpdateRoutineBlockSchema,
  UpsertRoutineTemplateSchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createRoutineController } from '../controllers/routine.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { RoutineService } from '../services/routine.service.js';

export interface RoutineRouterDeps {
  routineService: RoutineService;
  authenticate: RequestHandler;
}

const DateParams = z.object({ dateKey: DateKeySchema });
const BlockParams = z.object({ dateKey: DateKeySchema, blockId: EntityIdSchema });

export function createRoutineRouter(deps: RoutineRouterDeps): Router {
  const router = Router();
  const controller = createRoutineController(deps.routineService);

  router.use('/api/v1/routine', deps.authenticate);

  router.get('/api/v1/routine/today', controller.getToday);
  router.get('/api/v1/routine/template', controller.getTemplate);
  router.put(
    '/api/v1/routine/template',
    validateRequest({ body: UpsertRoutineTemplateSchema }),
    controller.upsertTemplate,
  );

  router.get(
    '/api/v1/routine/:dateKey',
    validateRequest({ params: DateParams }),
    controller.getByDate,
  );
  router.post(
    '/api/v1/routine/:dateKey/blocks',
    validateRequest({ params: DateParams, body: CreateRoutineBlockSchema }),
    controller.addBlock,
  );
  router.patch(
    '/api/v1/routine/:dateKey/blocks/:blockId',
    validateRequest({ params: BlockParams, body: UpdateRoutineBlockSchema }),
    controller.updateBlock,
  );
  router.delete(
    '/api/v1/routine/:dateKey/blocks/:blockId',
    validateRequest({ params: BlockParams }),
    controller.deleteBlock,
  );
  router.patch(
    '/api/v1/routine/:dateKey/blocks/:blockId/toggle',
    validateRequest({ params: BlockParams, body: ToggleRoutineBlockSchema }),
    controller.toggleBlock,
  );

  return router;
}
