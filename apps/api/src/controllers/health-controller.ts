import type { RequestHandler } from 'express';
import { HealthResponseSchema } from '@routine/shared';
import { checkHealth, type DatabaseStatusProvider } from '../services/health-service.js';

export function createHealthController(
  getDatabaseStatus: DatabaseStatusProvider,
): RequestHandler {
  return (_request, response, next) => {
    try {
      const databaseState = checkHealth(getDatabaseStatus);
      const payload = HealthResponseSchema.parse({
        status: databaseState === 'connected' ? 'ok' : 'degraded',
        service: 'routine-api',
        dependencies: { database: databaseState },
        checkedAt: new Date().toISOString(),
      });
      response.status(databaseState === 'connected' ? 200 : 503).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
