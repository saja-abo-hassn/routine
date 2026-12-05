import express, { type Express, type RequestHandler } from 'express';
import { errorHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { createSecurityMiddleware } from './middleware/security.js';
import { registerRoutes, type RouteDependencies } from './routes/index.js';
import { ApiError } from './utils/api-error.js';

export interface AppOptions extends RouteDependencies {
  webOrigin: string;
  healthCheck?: RequestHandler;
  enableRequestLogger?: boolean;
}

export function createApp(options: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  if (options.enableRequestLogger ?? true) {
    app.use(requestLogger);
  }
  app.use(...createSecurityMiddleware(options.webOrigin));
  app.use(express.json({ limit: '64kb' }));
  app.use(registerRoutes(options));

  app.use((_request, _response, next) => {
    next(ApiError.notFound('Endpoint not found.', 'ROUTE_NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
