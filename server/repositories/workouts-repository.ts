import type { AthleteSummary, WorkoutPayload, WorkoutSummary } from '../../shared/types.js';
import { db } from '../db.js';
import type { SqlRow } from '../lib/types.js';
import { latestSubscriptionField, mapAthleteSummary, mapWorkoutSummary, workoutSummarySelect } from './common.js';

export const listWorkouts = (): WorkoutSummary[] =>
  (db
    .prepare(`${workoutSummarySelect} GROUP BY w.id ORDER BY w.starts_at, w.ends_at`)
    .all() as SqlRow[]).map(mapWorkoutSummary);

export const ensureWorkoutExists = (workoutId: number): boolean => {
  const row = db.prepare('SELECT 1 AS ok FROM workouts WHERE id = ?').get(workoutId) as { ok?: number } | undefined;
  return Boolean(row?.ok);
};

export const createWorkoutRecord = (payload: WorkoutPayload): void => {
  db.prepare(`
    INSERT INTO workouts (class_name, coach_id, starts_at, ends_at, capacity, type_code, intensity_code)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.className,
    Number(payload.coachId),
    payload.startsAt,
    payload.endsAt,
    payload.capacity,
    payload.typeCode,
    payload.intensityCode,
  );
};

export const getWorkoutDependencyCounts = (workoutId: number) =>
  db
    .prepare(`
      SELECT
        (SELECT COUNT(*) FROM bookings WHERE workout_id = ?) AS bookingsCount,
        (SELECT COUNT(*) FROM visits WHERE workout_id = ?) AS visitsCount
    `)
    .get(workoutId, workoutId) as { bookingsCount: number; visitsCount: number };

export const deleteWorkoutRecord = (workoutId: number): void => {
  db.prepare('DELETE FROM workouts WHERE id = ?').run(workoutId);
};

export const listWorkoutBookings = (workoutId: number): AthleteSummary[] => {
  const rows = db
    .prepare(`
      SELECT
        a.id,
        a.name,
        a.status_code AS statusCode,
        a.join_date AS joinDate,
        ${latestSubscriptionField('a', 's.plan_code')} AS currentPlanCode,
        ${latestSubscriptionField('a', 's.end_date')} AS currentSubscriptionEndDate,
        MAX(v.visited_at) AS lastVisit
      FROM bookings b
      JOIN booking_statuses bs ON bs.code = b.status_code
      JOIN athletes a ON a.id = b.athlete_id
      LEFT JOIN visits v ON v.athlete_id = a.id
      WHERE b.workout_id = ? AND bs.is_current = 1
      GROUP BY a.id
      ORDER BY a.name
    `)
    .all(workoutId) as SqlRow[];

  return rows.map(mapAthleteSummary);
};

export const getWorkoutCapacity = (workoutId: number): number | null => {
  const row = db
    .prepare(`
      SELECT capacity
      FROM workouts
      WHERE id = ?
    `)
    .get(workoutId) as { capacity?: number } | undefined;

  return row?.capacity ?? null;
};

export const getExistingBooking = (workoutId: number, athleteId: number) =>
  db
    .prepare(`
      SELECT
        b.id,
        bs.is_current AS isCurrent,
        bs.can_reactivate AS canReactivate
      FROM bookings b
      JOIN booking_statuses bs ON bs.code = b.status_code
      WHERE b.workout_id = ? AND b.athlete_id = ?
      LIMIT 1
    `)
    .get(workoutId, athleteId) as
    | {
        id: number;
        isCurrent: number;
        canReactivate: number;
      }
    | undefined;

export const countCurrentBookings = (workoutId: number): number => {
  const row = db
    .prepare(`
      SELECT COUNT(*) AS bookedCount
      FROM bookings b
      JOIN booking_statuses bs ON bs.code = b.status_code
      WHERE b.workout_id = ? AND bs.is_current = 1
    `)
    .get(workoutId) as { bookedCount: number };

  return row.bookedCount;
};

export const reactivateBooking = (bookingId: number, statusCode: string, bookedAt: string): void => {
  db.prepare(`
    UPDATE bookings
    SET status_code = ?, booked_at = ?, reminder_method_code = NULL, reminder_offset_code = NULL
    WHERE id = ?
  `).run(statusCode, bookedAt, bookingId);
};

export const createBooking = (athleteId: number, workoutId: number, statusCode: string, bookedAt: string): void => {
  db.prepare(`
    INSERT INTO bookings (athlete_id, workout_id, status_code, booked_at)
    VALUES (?, ?, ?, ?)
  `).run(athleteId, workoutId, statusCode, bookedAt);
};

export const cancelBooking = (workoutId: number, athleteId: number, cancelledStatusCode: string): number =>
  db
    .prepare(`
      UPDATE bookings
      SET status_code = ?, reminder_method_code = NULL, reminder_offset_code = NULL
      WHERE workout_id = ?
        AND athlete_id = ?
        AND status_code IN (
          SELECT code
          FROM booking_statuses
          WHERE is_current = 1
        )
    `)
    .run(cancelledStatusCode, workoutId, athleteId).changes;

export const updateBookingReminder = (
  bookingId: number,
  reminderMethodCode: string | null,
  reminderOffsetCode: string | null,
): number =>
  db
    .prepare(`
      UPDATE bookings
      SET reminder_method_code = ?, reminder_offset_code = ?
      WHERE id = ?
        AND status_code IN (
          SELECT code
          FROM booking_statuses
          WHERE is_current = 1
        )
    `)
    .run(reminderMethodCode, reminderOffsetCode, bookingId).changes;
