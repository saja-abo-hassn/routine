import express, { type Express, type RequestHandler } from 'express';
import { errorHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { createSecurityMiddleware } from './middleware/security.js';
import { registerRoutes, type RouteDependencies } from './routes/index.js';
import { ApiError } from './utils/api-error.js';

export interface AppOptions extends RouteDependencies {
  webOrigin: string | string[];
  healthCheck?: RequestHandler;
  enableRequestLogger?: boolean;
  ensureDatabase?: RequestHandler;
}

export function createApp(options: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  if (options.enableRequestLogger ?? true) {
    app.use(requestLogger);
  }
  app.use(...createSecurityMiddleware(options.webOrigin));
  app.use(express.json({ limit: '512kb' }));
  if (options.ensureDatabase) {
    app.use('/api/v1', options.ensureDatabase);
  }
  app.use(
    registerRoutes({
      ...options,
      ...(options.auth
        ? {
            auth: {
              ...options.auth,
              webOrigin: options.auth.webOrigin ?? options.webOrigin,
            },
          }
        : {}),
    }),
  );

  app.use((_request, _response, next) => {
    next(ApiError.notFound('Endpoint not found.', 'ROUTE_NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
