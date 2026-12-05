import express, { type Express, type RequestHandler } from 'express';
import { connectDatabase } from './config/db.js';
import { getEnv, type Environment } from './config/env.js';
import { createRuntimeApp } from './create-runtime-app.js';
import { logger } from './lib/logger.js';
import { ApiError } from './utils/api-error.js';

let cachedRuntimeApp: Express | null = null;

function buildEnsureDatabaseMiddleware(env: Environment): RequestHandler {
  return async (request, _response, next) => {
    const isHealthRoute = request.path === '/health';
    const hasDatabaseConfig = !process.env.VERCEL || Boolean(process.env.MONGODB_URI?.trim());

    if (!hasDatabaseConfig) {
      if (isHealthRoute) {
        next();
        return;
      }
      next(
        new ApiError(
          503,
          'DATABASE_UNAVAILABLE',
          'Database connection is not configured yet. Set MONGODB_URI on Vercel.',
        ),
      );
      return;
    }

    try {
      await connectDatabase(env.MONGODB_URI);
      next();
    } catch (error) {
      logger.error(
        { errMessage: error instanceof Error ? error.message : 'Database connection error' },
        'Failed to connect to MongoDB in serverless handler',
      );
      if (isHealthRoute) {
        next();
        return;
      }
      next(
        new ApiError(
          503,
          'DATABASE_UNAVAILABLE',
          'Database connection is currently unavailable.',
        ),
      );
    }
  };
}

function getOrCreateRuntimeApp(): Express {
  if (!cachedRuntimeApp) {
    const env = getEnv();
    cachedRuntimeApp = createRuntimeApp(env, {
      ensureDatabase: buildEnsureDatabaseMiddleware(env),
    });
  }
  return cachedRuntimeApp;
}

const app = express();
app.set('trust proxy', 1);

app.use((request, response, next) => {
  try {
    const runtimeApp = getOrCreateRuntimeApp();
    runtimeApp(request, response, next);
  } catch (error) {
    logger.error(
      { errMessage: error instanceof Error ? error.message : 'Runtime initialization error' },
      'API runtime configuration error',
    );
    response.status(503).json({
      error: {
        code: 'API_NOT_CONFIGURED',
        message: 'API runtime environment is incomplete.',
      },
    });
  }
});

export default app;
