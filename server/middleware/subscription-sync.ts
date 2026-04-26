import type { RequestHandler } from 'express';
import { syncSubscriptionStatuses } from '../services/subscriptions-service.js';

export const subscriptionSyncMiddleware: RequestHandler = (_req, _res, next) => {
  syncSubscriptionStatuses();
  next();
};
