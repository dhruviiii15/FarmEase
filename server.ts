import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { configureCloudinary, isCloudinaryConfigured } from './server/config/cloudinary.ts';
import {
  connectDatabase,
  getDatabaseStatus,
} from './server/config/db.ts';
import { csrfOriginProtection } from './server/middleware/csrfOrigin.ts';
import { apiNotFoundHandler, errorHandler } from './server/middleware/errorHandler.ts';
import { apiRateLimiter } from './server/middleware/rateLimit.ts';
import { authRouter } from './server/routes/auth.ts';
import { equipmentRouter } from './server/routes/equipment.ts';
import { notificationsRouter } from './server/routes/notifications.ts';
import { profileRouter } from './server/routes/profile.ts';
import { rentalsRouter } from './server/routes/rentals.ts';
import { savedEquipmentRouter } from './server/routes/savedEquipment.ts';
import { tasksRouter } from './server/routes/tasks.ts';
import { uploadsRouter } from './server/routes/uploads.ts';
import { BUSINESS_TIMEZONE, todayIstIso } from './server/utils/dates.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  const app = express();
  app.set('trust proxy', 1);

  // Preserve AI Studio iframe embedding and external Pexels/Cloudinary image loading
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Initialize external services gracefully (non-fatal if credentials are not yet set)
  configureCloudinary();
  void connectDatabase();

  // API security middleware & foundation health endpoint
  app.use('/api', apiRateLimiter, csrfOriginProtection);

  app.get('/api/health', (_req, res) => {
    const db = getDatabaseStatus();
    res.json({
      ok: true,
      service: 'farmease-api',
      environment: isProd ? 'production' : 'development',
      timezone: BUSINESS_TIMEZONE,
      todayIst: todayIstIso(),
      database: db.status,
      ...(db.warning ? { databaseWarning: db.warning } : {}),
      cloudinary: isCloudinaryConfigured() ? 'configured' : 'unconfigured',
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/uploads', uploadsRouter);
  app.use('/api/equipment', equipmentRouter);
  app.use('/api/tasks', tasksRouter);
  app.use('/api/rentals', rentalsRouter);
  app.use('/api/saved-equipment', savedEquipmentRouter);
  app.use('/api/notifications', notificationsRouter);

  app.use('/api', apiNotFoundHandler);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `[FarmEase] Server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`
    );
  });
}

startServer().catch((err) => {
  console.error('[FarmEase] Fatal startup error:', err);
  process.exit(1);
});
