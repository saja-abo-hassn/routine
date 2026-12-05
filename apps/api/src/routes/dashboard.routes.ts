import { DateKeySchema } from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createDashboardController } from '../controllers/dashboard.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { DashboardService } from '../services/dashboard.service.js';

export interface DashboardRouterDeps {
  dashboardService: DashboardService;
  authenticate: RequestHandler;
}

const SummaryQuery = z.object({ date: DateKeySchema.optional() });

export function createDashboardRouter(deps: DashboardRouterDeps): Router {
  const router = Router();
  const controller = createDashboardController(deps.dashboardService);

  router.get(
    '/api/v1/dashboard/summary',
    deps.authenticate,
    validateRequest({ query: SummaryQuery }),
    controller.getSummary,
  );

  return router;
}
