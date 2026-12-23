import mongoose, { connectDatabase, disconnectDatabase } from './config/db.js';
import app from './app.js';

const PORT = Number(process.env.PORT || 4000);

function validateEnv() {
  const required = ['MONGODB_URI', 'JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.warn(`[Warning] Missing required env vars: ${missing.join(', ')}`);
  }
}

async function start() {
  validateEnv();

  // Connect to MongoDB before accepting HTTP traffic.
  await connectDatabase();
  const { host, name } = mongoose.connection;
  console.log(`[DB] MongoDB connected: ${host}/${name}`);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] CampusFind API listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error(`[Startup Error] Failed to start server: ${err.message}`);
  process.exit(1);
});
