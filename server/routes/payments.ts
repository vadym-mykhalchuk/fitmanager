import type { Express } from 'express';
import { listPayments } from '../repositories/payments-repository.js';

export const registerPaymentRoutes = (app: Express): void => {
  app.get('/api/payments', (_req, res) => {
    res.json(listPayments());
  });
};
