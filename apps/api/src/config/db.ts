import mongoose from 'mongoose';
import { logger } from '../lib/logger.js';

let pendingConnection: Promise<typeof mongoose> | null = null;

export async function connectDatabase(uri: string): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (pendingConnection) {
    return pendingConnection;
  }

  mongoose.set('strictQuery', true);
  pendingConnection = (async () => {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      logger.info('Connected to MongoDB');
      return mongoose;
    } finally {
      pendingConnection = null;
    }
  })();

  return pendingConnection;
}

export async function disconnectDatabase(): Promise<void> {
  pendingConnection = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

export function getMongooseDatabaseStatus(): 'connected' | 'unavailable' {
  return mongoose.connection.readyState === 1 ? 'connected' : 'unavailable';
}
