import { existsSync } from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adminRouter } from './routes/admin.js';
import { attemptsRouter } from './routes/attempts.js';
import { authRouter } from './routes/auth.js';
import { resultsRouter } from './routes/results.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (env.TRUST_PROXY > 0) app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/attempts', attemptsRouter);
  app.use('/api/results', resultsRouter);
  app.use('/api/admin', adminRouter);

  // Single-container deploy: serve the built React app from the same origin as the API.
  if (env.STATIC_DIR) {
    const dir = path.resolve(env.STATIC_DIR);
    const indexHtml = path.join(dir, 'index.html');
    if (!existsSync(indexHtml)) throw new Error(`STATIC_DIR has no index.html: ${dir}`);
    // Hashed build files never change, so browsers can cache them for a year.
    app.use('/assets', express.static(path.join(dir, 'assets'), { immutable: true, maxAge: '1y', index: false }));
    app.use(express.static(dir, { index: false, maxAge: '1h' }));
    // Any other page URL gets the app shell; the React app decides what to show.
    // Missing files (anything with an extension, e.g. an old /assets/*.js) stay a real 404.
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api') || path.extname(req.path)) return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
