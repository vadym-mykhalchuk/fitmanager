import type { Express } from 'express';
import { getReferenceData } from '../repositories/reference-repository.js';

export const registerReferenceDataRoutes = (app: Express): void => {
  app.get('/api/reference-data', (_req, res) => {
    res.json(getReferenceData());
  });
};
