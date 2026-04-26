import type { Express } from 'express';
import { getDatabasePath } from '../db.js';
import { businessTables, technicalTables } from '../lib/constants.js';

export const registerMetaRoutes = (app: Express): void => {
  app.get('/api/meta', (_req, res) => {
    res.json({
      databasePath: getDatabasePath(),
      businessTables,
      technicalTables,
      tables: [...businessTables, ...technicalTables],
    });
  });
};
