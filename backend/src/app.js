import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getDbStatus } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Required behind Render's reverse proxy for accurate client IPs & rate limiting
app.set('trust proxy', 1);

app.use(helmet());

// Flexible CORS for local dev + Vercel production/preview URLs
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // Allow curl / mobile / server-to-server
      const normalized = origin.replace(/\/+$/, '');
      const allowed =
        env.clientUrls.includes('*') ||
        env.clientUrls.includes(normalized) ||
        (!env.isProduction && /^http:\/\/localhost:\d+$/.test(normalized)) ||
        env.clientUrls.some((pattern) => {
          if (!pattern.includes('*')) return false;
          const regex = new RegExp(
            `^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`
          );
          return regex.test(normalized);
        });

      if (allowed) return callback(null, true);
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!env.isProduction) {
  app.use(morgan('dev'));
} else {
  app.use(morgan('tiny'));
}

// Health check for Render
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'campus-event-backend',
    status: 'ok',
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'UniEvents — College Event & Registration Management API',
    health: '/api/health',
    docs: '/api/events',
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
