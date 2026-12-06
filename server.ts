import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import * as helmetModule from 'helmet';
const helmet = helmetModule.default;
import { configureCloudinary, isCloudinaryConfigured } from './server/config/cloudinary.ts';
import {
  connectDatabase,
  getDatabaseStatus,
} from './server/config/db.ts';
import { csrfOriginProtection } from './server/middleware/csrfOrigin.ts';
import { apiNotFoundHandler, errorHandler } from './server/middleware/errorHandler.ts';
import { apiRateLimiter } from './server/middleware/rateLimit.ts';
import { requireDatabase } from './server/middleware/requireDatabase.ts';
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

const isProd = process.env.NODE_ENV === 'production';
const isVercel = process.env.VERCEL === '1';

// ─── App constructed at module scope ─────────────────────────────────────────
// Vercel requires a synchronous default export of the Express instance.
// Everything below runs once when the module is first loaded.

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

// Kick off the MongoDB connection immediately so the cached promise is ready
// before the first request arrives. requireDatabase (registered below) awaits
// this same promise — it never creates a second connection.
configureCloudinary();
void connectDatabase();

// Rate limiter + CSRF applied to every /api/* request
app.use('/api', apiRateLimiter, csrfOriginProtection);

// /api/health is intentionally exempt from requireDatabase so it always
// responds even when MongoDB is unavailable or not yet configured.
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

// All routes after this point require a live database connection.
// requireDatabase awaits the module-scoped connection promise — no new
// connection is created per request.
app.use('/api', requireDatabase);

app.use('/api/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/equipment', equipmentRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/rentals', rentalsRouter);
app.use('/api/saved-equipment', savedEquipmentRouter);
app.use('/api/notifications', notificationsRouter);

app.use('/api', apiNotFoundHandler);

// Local production static serving (public/ built by vite build).
// Skipped on Vercel — the CDN serves public/ directly and express.static()
// is explicitly ignored by the Vercel runtime.
if (isProd && !isVercel) {
  const publicDir = path.resolve(__dirname, 'public');
  app.use(express.static(publicDir));
  // Catch-all for client-side SPA routes when testing locally
  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

// ─── Vercel export ────────────────────────────────────────────────────────────
// Vercel detects server.ts at the project root, finds this default export, and
// wraps the app as a single Vercel Function. app.listen() is guarded below so
// it never runs on Vercel.
export default app;

// ─── Local startup only (dev + local prod) ───────────────────────────────────
// When VERCEL=1 this entire block is skipped.
if (!isVercel) {
  const port = Number(process.env.PORT) || 3000;

  (async () => {
    if (!isProd) {
      // Attach Vite dev middleware only for local development.
      // Registered here — after all API routes — so it falls through to Vite
      // only when no API route matched.
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }

    // errorHandler is always the final middleware in the chain, registered
    // after Vite middleware in development so it covers all layers.
    app.use(errorHandler);

    app.listen(port, '0.0.0.0', () => {
      console.log(
        `[FarmEase] Server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`
      );
    });
  })().catch((err) => {
    console.error('[FarmEase] Fatal startup error:', err);
    process.exit(1);
  });
} else {
  // On Vercel errorHandler must still be registered — the IIFE above is
  // skipped entirely, so it is added here for the Vercel code path.
  app.use(errorHandler);
}
