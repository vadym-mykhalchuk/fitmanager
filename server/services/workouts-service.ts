import type { WorkoutPayload } from '../../shared/types.js';
import { runInTransaction } from '../db.js';
import { RequestError } from '../lib/errors.js';
import { ensureUtcTimestamp, isoTimestamp, normalizeRequiredText, parseId } from '../lib/validation.js';
import { ensureAthleteExists } from '../repositories/athletes-repository.js';
import { ensureCoachExists } from '../repositories/coaches-repository.js';
import {
  getCancelledBookingStatusCode,
  getDefaultBookingStatusCode,
  referenceExists,
} from '../repositories/reference-repository.js';
import {
  cancelBooking,
  countCurrentBookings,
  createBooking,
  createWorkoutRecord,
  deleteWorkoutRecord,
  ensureWorkoutExists,
  getExistingBooking,
  getWorkoutCapacity,
  getWorkoutDependencyCounts,
  listWorkouts,
  updateBookingReminder as updateBookingReminderRecord,
  reactivateBooking,
} from '../repositories/workouts-repository.js';

export const createWorkout = (payload: WorkoutPayload) => {
  const className = normalizeRequiredText(payload.className);
  const coachId = parseId(payload.coachId);
  const startsAt = ensureUtcTimestamp(payload.startsAt);
  const endsAt = ensureUtcTimestamp(payload.endsAt);
  const capacity = Number(payload.capacity);
  const typeCode = normalizeRequiredText(payload.typeCode);
  const intensityCode = normalizeRequiredText(payload.intensityCode);

  if (
    !className ||
    !coachId ||
    !ensureCoachExists(coachId) ||
    !startsAt ||
    !endsAt ||
    endsAt <= startsAt ||
    !Number.isInteger(capacity) ||
    capacity <= 0 ||
    !typeCode ||
    !intensityCode ||
    !referenceExists('workout_types', typeCode) ||
    !referenceExists('workout_intensities', intensityCode)
  ) {
    throw new RequestError(400, 'Некоректні дані тренування.');
  }

  createWorkoutRecord({
    className,
    coachId: String(coachId),
    startsAt,
    endsAt,
    capacity,
    typeCode,
    intensityCode,
  });

  return listWorkouts();
};

export const deleteWorkout = (workoutId: number): void => {
  if (!ensureWorkoutExists(workoutId)) {
    throw new RequestError(404, 'Тренування не знайдено.');
  }

  const dependencyRow = getWorkoutDependencyCounts(workoutId);
  if (dependencyRow.bookingsCount > 0 || dependencyRow.visitsCount > 0) {
    throw new RequestError(409, 'Неможливо видалити тренування: у БД вже є пов’язані записи.');
  }

  deleteWorkoutRecord(workoutId);
};

export const addWorkoutBooking = (workoutId: number, athleteId: number): void => {
  const defaultBookingStatusCode = getDefaultBookingStatusCode();

  if (!defaultBookingStatusCode) {
    throw new RequestError(400, 'Некоректні дані для запису на тренування.');
  }

  runInTransaction(() => {
    const workoutCapacity = getWorkoutCapacity(workoutId);

    if (!workoutCapacity) {
      throw new RequestError(404, 'Тренування не знайдено.');
    }

    if (!ensureAthleteExists(athleteId)) {
      throw new RequestError(404, 'Атлета не знайдено.');
    }

    const existingBooking = getExistingBooking(workoutId, athleteId);

    if (existingBooking?.isCurrent) {
      throw new RequestError(409, 'Атлет уже записаний на це тренування.');
    }

    if (countCurrentBookings(workoutId) >= workoutCapacity) {
      throw new RequestError(409, 'На це тренування вже немає вільних місць.');
    }

    if (existingBooking) {
      if (!existingBooking.canReactivate) {
        throw new RequestError(409, 'Для цього атлета вже є завершений запис на це тренування.');
      }

      reactivateBooking(existingBooking.id, defaultBookingStatusCode, isoTimestamp(new Date()));
      return;
    }

    createBooking(athleteId, workoutId, defaultBookingStatusCode, isoTimestamp(new Date()));
  });
};

export const removeWorkoutBooking = (workoutId: number, athleteId: number): void => {
  const cancelledBookingStatusCode = getCancelledBookingStatusCode();

  if (!cancelledBookingStatusCode) {
    throw new RequestError(400, 'Некоректні дані для скасування запису.');
  }

  const changes = cancelBooking(workoutId, athleteId, cancelledBookingStatusCode);
  if (changes === 0) {
    throw new RequestError(404, 'Активний запис не знайдено.');
  }
};

export const saveBookingReminder = (
  bookingId: number,
  reminderMethodCode: string | null,
  reminderOffsetCode: string | null,
): void => {
  if ((reminderMethodCode && !reminderOffsetCode) || (!reminderMethodCode && reminderOffsetCode)) {
    throw new RequestError(400, 'Спосіб і час нагадування потрібно передавати разом.');
  }

  if (
    (reminderMethodCode && !referenceExists('reminder_methods', reminderMethodCode)) ||
    (reminderOffsetCode && !referenceExists('reminder_offsets', reminderOffsetCode))
  ) {
    throw new RequestError(400, 'Некоректні параметри нагадування.');
  }

  const changes = updateBookingReminderRecord(bookingId, reminderMethodCode, reminderOffsetCode);
  if (changes === 0) {
    throw new RequestError(404, 'Запис не знайдено.');
  }
};
