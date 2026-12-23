import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
  } catch (err) {
    const isSrvDnsError =
      env.mongoUri.startsWith('mongodb+srv://') &&
      (err.message?.includes('querySrv') ||
        err.code === 'ECONNREFUSED' ||
        err.code === 'ENOTFOUND' ||
        err.code === 'ETIMEOUT');

    if (!isSrvDnsError) throw err;

    // Fallback for Windows / ISP DNS resolvers that block Node.js SRV lookups
    console.warn(`SRV DNS lookup failed (${err.message}). Retrying with public DNS (8.8.8.8, 1.1.1.1)...`);
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 15000,
    });
  }

  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}
