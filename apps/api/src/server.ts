import { connectDatabase, disconnectDatabase } from './config/db.js';
import { getEnv } from './config/env.js';
import { createRuntimeApp } from './create-runtime-app.js';
import { logger } from './lib/logger.js';

async function bootstrap() {
  const env = getEnv();
  await connectDatabase(env.MONGODB_URI);

  const app = createRuntimeApp(env);

  const server = app.listen(env.API_PORT, () => {
    logger.info({ port: env.API_PORT }, 'Routine API listening');
  });

  async function shutdown(signal: string) {
    logger.info({ signal }, 'Shutting down Routine API');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start Routine API');
  process.exit(1);
});
