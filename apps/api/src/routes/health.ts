import { Router, type RequestHandler } from 'express';

export function createHealthRouter(handler: RequestHandler): Router {
  const router = Router();
  router.get('/api/v1/health', handler);
  return router;
}
