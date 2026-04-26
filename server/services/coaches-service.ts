import type { CoachPayload } from '../../shared/types.js';
import { runInTransaction } from '../db.js';
import { RequestError } from '../lib/errors.js';
import { normalizeRequiredText, normalizeScheduleSlots } from '../lib/validation.js';
import {
  countCoachWorkoutDependencies,
  createCoachRecord,
  deleteCoachRecord,
  ensureCoachExists,
  getCoachById,
  listCoaches,
  replaceCoachSchedule,
  updateCoachFields,
} from '../repositories/coaches-repository.js';

export const createCoach = (payload: CoachPayload) => {
  const name = normalizeRequiredText(payload.name);
  const specialty = normalizeRequiredText(payload.specialty);
  const scheduleSlots = normalizeScheduleSlots(payload.scheduleSlots ?? []);

  if (!name || !specialty || scheduleSlots === null) {
    throw new RequestError(400, 'Некоректні дані коуча.');
  }

  runInTransaction(() => {
    const coachId = createCoachRecord(name, specialty);
    replaceCoachSchedule(coachId, scheduleSlots);
  });

  return listCoaches();
};

export const updateCoach = (coachId: number, payload: Partial<CoachPayload> & { rating?: number }) => {
  if (!ensureCoachExists(coachId)) {
    throw new RequestError(404, 'Коуча не знайдено.');
  }

  const updates: { name?: string; specialty?: string; rating?: number } = {};

  if (payload.name !== undefined) {
    const name = normalizeRequiredText(payload.name);
    if (!name) {
      throw new RequestError(400, "Ім’я коуча не може бути порожнім.");
    }
    updates.name = name;
  }

  if (payload.specialty !== undefined) {
    const specialty = normalizeRequiredText(payload.specialty);
    if (!specialty) {
      throw new RequestError(400, 'Спеціалізація коуча не може бути порожньою.');
    }
    updates.specialty = specialty;
  }

  if (payload.rating !== undefined) {
    const rating = Number(payload.rating);
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      throw new RequestError(400, 'Рейтинг має бути в межах від 0 до 5.');
    }
    updates.rating = rating;
  }

  const scheduleSlots =
    payload.scheduleSlots === undefined ? undefined : normalizeScheduleSlots(payload.scheduleSlots ?? []);

  if (payload.scheduleSlots !== undefined && scheduleSlots === null) {
    throw new RequestError(400, 'Некоректні слоти розкладу коуча.');
  }

  if (!Object.keys(updates).length && scheduleSlots === undefined) {
    throw new RequestError(400, 'Немає змін для збереження.');
  }

  runInTransaction(() => {
    updateCoachFields(coachId, updates);

    if (scheduleSlots !== undefined) {
      replaceCoachSchedule(coachId, scheduleSlots ?? []);
    }
  });

  const coach = getCoachById(coachId);
  if (!coach) {
    throw new RequestError(500, 'Не вдалося зчитати оновленого коуча.');
  }

  return coach;
};

export const deleteCoach = (coachId: number): void => {
  if (!ensureCoachExists(coachId)) {
    throw new RequestError(404, 'Коуча не знайдено.');
  }

  if (countCoachWorkoutDependencies(coachId) > 0) {
    throw new RequestError(409, 'Неможливо видалити коуча: для нього вже створені тренування.');
  }

  runInTransaction(() => {
    replaceCoachSchedule(coachId, []);
    deleteCoachRecord(coachId);
  });
};
