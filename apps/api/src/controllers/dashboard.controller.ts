import type { RequestHandler } from 'express';
import type { DashboardService } from '../services/dashboard.service.js';
import { getValidatedQuery, requireAuthUserId } from '../utils/auth-context.js';

export interface DashboardController {
  getSummary: RequestHandler;
}

export function createDashboardController(
  dashboardService: DashboardService,
): DashboardController {
  return {
    getSummary: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ date?: string }>(request);
        const summary = await dashboardService.getSummary(
          requireAuthUserId(request),
          query.date,
        );
        response.status(200).json(summary);
      } catch (error) {
        next(error);
      }
    },
  };
}
