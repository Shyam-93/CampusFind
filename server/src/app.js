import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { checkDatabaseHealth } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import itemsRoutes from './routes/items.routes.js';
import claimsRoutes from './routes/claims.routes.js';
import adminRoutes from './routes/admin.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../uploads');

const app = express();

// Allow single origin or comma-separated origins from environment variable.
const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
      // Allow non-browser tools (curl, Postman) that send no Origin header.
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', async (_req, res) => {
  try {
    const dbOk = await checkDatabaseHealth();
    return res.status(dbOk ? 200 : 503).json({
      ok: dbOk,
      status: dbOk ? 'ok' : 'degraded',
      database: dbOk ? 'connected' : 'unreachable',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      ok: false,
      status: 'error',
      database: 'unreachable',
      error: process.env.NODE_ENV === 'production' ? 'Database check failed.' : err.message,
    });
  }
});

// Mount feature routers.
app.use('/api/auth', authRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api', claimsRoutes);
app.use('/api/admin', adminRoutes);

// 404 fallback for unknown API routes.
app.use('/api', (_req, res) => {
  return res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized error handler.
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON request body.' });
  }
  if (err.message && err.message.startsWith('CORS policy blocked')) {
    return res.status(403).json({ error: err.message });
  }
  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || err.message;
    return res.status(400).json({ error: firstMsg });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid value for field "${err.path}".` });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'A record with that unique value already exists.' });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err.message || 'Internal server error.';

  return res.status(statusCode).json({ error: message });
});

export default app;
