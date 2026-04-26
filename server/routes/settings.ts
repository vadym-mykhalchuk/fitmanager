import type { Express, Request } from 'express';
import type { SettingsPayload } from '../../shared/types.js';
import { getSettings } from '../repositories/settings-repository.js';
import { updateSettings } from '../services/settings-service.js';

export const registerSettingsRoutes = (app: Express): void => {
  app.get('/api/settings', (_req, res) => {
    res.json(getSettings());
  });

  app.patch('/api/settings', (req: Request<unknown, unknown, SettingsPayload>, res) => {
    res.json(updateSettings(req.body));
  });
};
