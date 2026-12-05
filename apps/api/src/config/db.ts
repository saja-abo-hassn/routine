import mongoose from 'mongoose';
import { logger } from '../lib/logger.js';

export async function connectDatabase(uri: string): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  logger.info('Connected to MongoDB');
  return mongoose;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

export function getMongooseDatabaseStatus(): 'connected' | 'unavailable' {
  return mongoose.connection.readyState === 1 ? 'connected' : 'unavailable';
}
