import {
  CreateAppointmentSchema,
  CreateWorkTaskSchema,
  DateKeySchema,
  EntityIdSchema,
  MonthKeySchema,
  UpdateAppointmentSchema,
  UpdateWorkTaskSchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createWorkPillarController } from '../controllers/work-pillar.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { WorkService } from '../services/work.service.js';

export interface WorkPillarRouterDeps {
  workService: WorkService;
  authenticate: RequestHandler;
}

const IdParams = z.object({ id: EntityIdSchema });
const MonthQuery = z.object({ month: MonthKeySchema.optional() });
const DateOrMonthQuery = z.object({
  date: DateKeySchema.optional(),
  month: MonthKeySchema.optional(),
});

export function createWorkPillarRouter(deps: WorkPillarRouterDeps): Router {
  const router = Router();
  const controller = createWorkPillarController(deps.workService);

  router.use('/api/v1/pillars/work', deps.authenticate);

  router.get(
    '/api/v1/pillars/work/calendar',
    validateRequest({ query: MonthQuery }),
    controller.getCalendar,
  );

  router.get(
    '/api/v1/pillars/work/tasks',
    validateRequest({ query: DateOrMonthQuery }),
    controller.listTasks,
  );
  router.post(
    '/api/v1/pillars/work/tasks',
    validateRequest({ body: CreateWorkTaskSchema }),
    controller.createTask,
  );
  router.patch(
    '/api/v1/pillars/work/tasks/:id',
    validateRequest({ params: IdParams, body: UpdateWorkTaskSchema }),
    controller.updateTask,
  );
  router.delete(
    '/api/v1/pillars/work/tasks/:id',
    validateRequest({ params: IdParams }),
    controller.deleteTask,
  );

  router.get(
    '/api/v1/pillars/work/appointments',
    validateRequest({ query: DateOrMonthQuery }),
    controller.listAppointments,
  );
  router.post(
    '/api/v1/pillars/work/appointments',
    validateRequest({ body: CreateAppointmentSchema }),
    controller.createAppointment,
  );
  router.patch(
    '/api/v1/pillars/work/appointments/:id',
    validateRequest({ params: IdParams, body: UpdateAppointmentSchema }),
    controller.updateAppointment,
  );
  router.delete(
    '/api/v1/pillars/work/appointments/:id',
    validateRequest({ params: IdParams }),
    controller.deleteAppointment,
  );

  router.get('/api/v1/pillars/work/reminders/due', controller.getDueReminders);

  return router;
}
