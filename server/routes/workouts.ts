import type { Express, Request } from 'express';
import type { WorkoutPayload } from '../../shared/types.js';
import { RequestError } from '../lib/errors.js';
import { normalizeRequiredText, parseId } from '../lib/validation.js';
import { listWorkoutBookings, listWorkouts } from '../repositories/workouts-repository.js';
import {
  addWorkoutBooking,
  createWorkout,
  deleteWorkout,
  removeWorkoutBooking,
  saveBookingReminder,
} from '../services/workouts-service.js';

export const registerWorkoutRoutes = (app: Express): void => {
  app.get('/api/workouts', (_req, res) => {
    res.json(listWorkouts());
  });

  app.post('/api/workouts', (req: Request<unknown, unknown, WorkoutPayload>, res) => {
    res.status(201).json(createWorkout(req.body));
  });

  app.delete('/api/workouts/:id', (req, res) => {
    const workoutId = parseId(req.params.id);
    if (!workoutId) {
      throw new RequestError(400, 'Некоректний ID тренування.');
    }

    deleteWorkout(workoutId);
    res.status(204).end();
  });

  app.get('/api/workouts/:id/bookings', (req, res) => {
    const workoutId = parseId(req.params.id);
    if (!workoutId) {
      throw new RequestError(400, 'Некоректний ID тренування.');
    }

    res.json(listWorkoutBookings(workoutId));
  });

  app.post('/api/workouts/:id/bookings', (req, res) => {
    const workoutId = parseId(req.params.id);
    const athleteId = parseId(String(req.body.athleteId ?? ''));

    if (!workoutId || !athleteId) {
      throw new RequestError(400, 'Некоректні дані для запису на тренування.');
    }

    addWorkoutBooking(workoutId, athleteId);
    res.status(201).json({ ok: true });
  });

  app.delete('/api/workouts/:workoutId/bookings/:athleteId', (req, res) => {
    const workoutId = parseId(req.params.workoutId);
    const athleteId = parseId(req.params.athleteId);

    if (!workoutId || !athleteId) {
      throw new RequestError(400, 'Некоректні дані для скасування запису.');
    }

    removeWorkoutBooking(workoutId, athleteId);
    res.status(204).end();
  });

  app.patch('/api/bookings/:id/reminder', (req, res) => {
    const bookingId = parseId(req.params.id);
    if (!bookingId) {
      throw new RequestError(400, 'Некоректний ID запису.');
    }

    const reminderMethodCode =
      req.body.reminderMethodCode === null || req.body.reminderMethodCode === undefined
        ? null
        : normalizeRequiredText(req.body.reminderMethodCode);
    const reminderOffsetCode =
      req.body.reminderOffsetCode === null || req.body.reminderOffsetCode === undefined
        ? null
        : normalizeRequiredText(req.body.reminderOffsetCode);

    saveBookingReminder(bookingId, reminderMethodCode, reminderOffsetCode);
    res.json({ ok: true });
  });
};
