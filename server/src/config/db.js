import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Return clear errors for invalid queries and match schema strictly.
mongoose.set('strictQuery', true);

/**
 * Connects to MongoDB using process.env.MONGODB_URI.
 * Must resolve before Express begins listening on PORT.
 */
export async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    throw new Error('MONGODB_URI environment variable is not configured. Check server/.env.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri.trim(), {
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

/**
 * Cleanly closes the active MongoDB connection.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Verifies MongoDB connectivity with a lightweight admin ping.
 */
export async function checkDatabaseHealth() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }
  const result = await mongoose.connection.db.admin().ping();
  return result?.ok === 1;
}

export default mongoose;
