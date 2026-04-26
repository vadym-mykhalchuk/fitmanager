import type { Express, Request } from 'express';
import type { AthletePayload, RenewPayload } from '../../shared/types.js';
import { RequestError } from '../lib/errors.js';
import { parseId } from '../lib/validation.js';
import { getAthleteDetails, listAthletes } from '../repositories/athletes-repository.js';
import { createAthlete, deleteAthlete, renewAthlete, updateAthlete } from '../services/athletes-service.js';

export const registerAthleteRoutes = (app: Express): void => {
  app.get('/api/athletes', (_req, res) => {
    res.json(listAthletes());
  });

  app.post('/api/athletes', (req: Request<unknown, unknown, AthletePayload>, res) => {
    const athlete = createAthlete(req.body);
    res.status(201).json(athlete);
  });

  app.patch('/api/athletes/:id', (req, res) => {
    const athleteId = parseId(req.params.id);
    if (!athleteId) {
      throw new RequestError(400, 'Некоректний ID атлета.');
    }

    res.json(updateAthlete(athleteId, req.body));
  });

  app.delete('/api/athletes/:id', (req, res) => {
    const athleteId = parseId(req.params.id);
    if (!athleteId) {
      throw new RequestError(400, 'Некоректний ID атлета.');
    }

    deleteAthlete(athleteId);
    res.status(204).end();
  });

  app.get('/api/athletes/:id/details', (req, res) => {
    const athleteId = parseId(req.params.id);
    if (!athleteId) {
      throw new RequestError(400, 'Некоректний ID атлета.');
    }

    const details = getAthleteDetails(athleteId);
    if (!details) {
      throw new RequestError(404, 'Атлета не знайдено.');
    }

    res.json(details);
  });

  app.post('/api/athletes/:id/renew', (req: Request<{ id: string }, unknown, RenewPayload>, res) => {
    const athleteId = parseId(req.params.id);
    if (!athleteId) {
      throw new RequestError(400, 'Некоректний ID атлета.');
    }

    res.json(renewAthlete(athleteId, req.body));
  });
};
