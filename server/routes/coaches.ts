import type { Express, Request } from 'express';
import type { CoachPayload } from '../../shared/types.js';
import { RequestError } from '../lib/errors.js';
import { parseId } from '../lib/validation.js';
import { listCoaches } from '../repositories/coaches-repository.js';
import { createCoach, deleteCoach, updateCoach } from '../services/coaches-service.js';

export const registerCoachRoutes = (app: Express): void => {
  app.get('/api/coaches', (_req, res) => {
    res.json(listCoaches());
  });

  app.post('/api/coaches', (req: Request<unknown, unknown, CoachPayload>, res) => {
    res.status(201).json(createCoach(req.body));
  });

  app.patch('/api/coaches/:id', (req, res) => {
    const coachId = parseId(req.params.id);
    if (!coachId) {
      throw new RequestError(400, 'Некоректний ID коуча.');
    }

    res.json(updateCoach(coachId, req.body));
  });

  app.delete('/api/coaches/:id', (req, res) => {
    const coachId = parseId(req.params.id);
    if (!coachId) {
      throw new RequestError(400, 'Некоректний ID коуча.');
    }

    deleteCoach(coachId);
    res.status(204).end();
  });
};
