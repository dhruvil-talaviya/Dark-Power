import mongoose from 'mongoose';
import { env } from './env';

let isConnected = false;

export async function connectDatabase(uri = env.mongoUri): Promise<typeof mongoose> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose;
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    maxPoolSize: 25,
    minPoolSize: 2,
    maxIdleTimeMS: 30_000,
    connectTimeoutMS: 8000,
    socketTimeoutMS: 20_000,
    serverSelectionTimeoutMS: 8000,
  });

  isConnected = true;
  if (env.nodeEnv !== 'test') {
    console.log(`[MongoDB] Connected to ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
}
