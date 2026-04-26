import type { Express } from 'express';
import { getDashboard } from '../repositories/dashboard-repository.js';

export const registerDashboardRoutes = (app: Express): void => {
  app.get('/api/dashboard', (_req, res) => {
    res.json(getDashboard());
  });
};
