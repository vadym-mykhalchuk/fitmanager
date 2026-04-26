import fs from 'fs';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';
import { corsMiddleware } from './middleware/cors.js';
import { errorHandler } from './middleware/error-handler.js';
import { subscriptionSyncMiddleware } from './middleware/subscription-sync.js';
import { registerAthleteRoutes } from './routes/athletes.js';
import { registerCoachRoutes } from './routes/coaches.js';
import { registerDashboardRoutes } from './routes/dashboard.js';
import { registerMetaRoutes } from './routes/meta.js';
import { registerPaymentRoutes } from './routes/payments.js';
import { registerReferenceDataRoutes } from './routes/reference-data.js';
import { registerSettingsRoutes } from './routes/settings.js';
import { registerWorkoutRoutes } from './routes/workouts.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

export const createApp = () => {
  const app = express();

  app.use(express.json());
  app.use(corsMiddleware);
  app.use(subscriptionSyncMiddleware);

  registerReferenceDataRoutes(app);
  registerDashboardRoutes(app);
  registerAthleteRoutes(app);
  registerWorkoutRoutes(app);
  registerCoachRoutes(app);
  registerPaymentRoutes(app);
  registerSettingsRoutes(app);

  if (process.env.NODE_ENV !== 'production') {
    registerMetaRoutes(app);
  }

  if (fs.existsSync(DIST_DIR) && fs.existsSync(INDEX_HTML_PATH)) {
    app.use(express.static(DIST_DIR));

    app.get('*', (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        next();
        return;
      }

      res.sendFile(INDEX_HTML_PATH);
    });
  }

  app.use(errorHandler);

  return app;
};
