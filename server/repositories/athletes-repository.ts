import type {
  ActiveBooking,
  AthleteDetails,
  BookingHistoryItem,
  SubscriptionRecord,
  VisitHistoryItem,
} from '../../shared/types.js';
import { db } from '../db.js';
import {
  ACTIVE_SUBSCRIPTION_STATUS_CODE,
  CANCELLED_SUBSCRIPTION_STATUS_CODE,
  EXPIRED_SUBSCRIPTION_STATUS_CODE,
} from '../lib/constants.js';
import type { SqlRow } from '../lib/types.js';
import { addMonths, isoDate, isoTimestamp } from '../lib/validation.js';
import { athleteSummarySelect, mapAthleteSummary, mapPayment } from './common.js';

export const listAthletes = () =>
  (db
    .prepare(`${athleteSummarySelect} GROUP BY a.id ORDER BY a.name`)
    .all() as SqlRow[]).map(mapAthleteSummary);

export const ensureAthleteExists = (athleteId: number): boolean => {
  const row = db.prepare('SELECT 1 AS ok FROM athletes WHERE id = ?').get(athleteId) as { ok?: number } | undefined;
  return Boolean(row?.ok);
};

export const getAthleteDetails = (athleteId: number): AthleteDetails | null => {
  const athleteRow = db
    .prepare(`${athleteSummarySelect} WHERE a.id = ? GROUP BY a.id`)
    .get(athleteId) as SqlRow | undefined;

  if (!athleteRow) {
    return null;
  }

  const activeBookings = (db
    .prepare(`
      SELECT
        b.id,
        w.id AS workoutId,
        w.class_name AS workoutName,
        w.starts_at AS startsAt,
        w.ends_at AS endsAt,
        c.name AS trainer,
        b.status_code AS statusCode,
        b.reminder_method_code AS reminderMethodCode,
        b.reminder_offset_code AS reminderOffsetCode
      FROM bookings b
      JOIN booking_statuses bs ON bs.code = b.status_code
      JOIN workouts w ON w.id = b.workout_id
      JOIN coaches c ON c.id = w.coach_id
      WHERE b.athlete_id = ? AND bs.is_current = 1
      ORDER BY w.starts_at, w.ends_at
    `)
    .all(athleteId) as SqlRow[]).map(
    (row): ActiveBooking => ({
      id: String(row.id),
      workoutId: String(row.workoutId),
      workoutName: String(row.workoutName),
      startsAt: String(row.startsAt),
      endsAt: String(row.endsAt),
      trainer: String(row.trainer),
      statusCode: String(row.statusCode),
      reminderMethodCode: row.reminderMethodCode ? String(row.reminderMethodCode) : null,
      reminderOffsetCode: row.reminderOffsetCode ? String(row.reminderOffsetCode) : null,
    }),
  );

  const bookingHistory = (db
    .prepare(`
      SELECT
        b.id,
        w.id AS workoutId,
        w.class_name AS workoutName,
        w.starts_at AS startsAt,
        w.ends_at AS endsAt,
        c.name AS trainer,
        b.status_code AS statusCode
      FROM bookings b
      JOIN booking_statuses bs ON bs.code = b.status_code
      JOIN workouts w ON w.id = b.workout_id
      JOIN coaches c ON c.id = w.coach_id
      WHERE b.athlete_id = ? AND bs.is_history = 1
      ORDER BY w.starts_at DESC, w.ends_at DESC
    `)
    .all(athleteId) as SqlRow[]).map(
    (row): BookingHistoryItem => ({
      id: String(row.id),
      workoutId: String(row.workoutId),
      workoutName: String(row.workoutName),
      startsAt: String(row.startsAt),
      endsAt: String(row.endsAt),
      trainer: String(row.trainer),
      statusCode: String(row.statusCode),
    }),
  );

  const visitHistory = (db
    .prepare(`
      SELECT
        v.id,
        v.visited_at AS visitedAt,
        v.workout_id AS workoutId,
        w.class_name AS workoutName
      FROM visits v
      LEFT JOIN workouts w ON w.id = v.workout_id
      WHERE v.athlete_id = ?
      ORDER BY v.visited_at DESC
    `)
    .all(athleteId) as SqlRow[]).map(
    (row): VisitHistoryItem => ({
      id: String(row.id),
      visitedAt: String(row.visitedAt),
      workoutId: row.workoutId ? String(row.workoutId) : null,
      workoutName: row.workoutName ? String(row.workoutName) : null,
      kind: row.workoutId ? 'workout' : 'general',
    }),
  );

  const payments = (db
    .prepare(`
      SELECT
        p.id,
        s.id AS subscriptionId,
        s.athlete_id AS athleteId,
        a.name AS athleteName,
        p.amount_cents AS amountCents,
        s.plan_code AS planCode,
        p.paid_at AS paidAt,
        p.payment_type_code AS paymentTypeCode,
        pt.display_name AS paymentTypeLabel
      FROM payments p
      JOIN subscriptions s ON s.id = p.subscription_id
      JOIN athletes a ON a.id = s.athlete_id
      JOIN payment_types pt ON pt.code = p.payment_type_code
      WHERE s.athlete_id = ?
      ORDER BY p.paid_at DESC, p.id DESC
    `)
    .all(athleteId) as SqlRow[]).map(mapPayment);

  const subscriptionHistory = (db
    .prepare(`
      SELECT
        id,
        plan_code AS planCode,
        start_date AS startDate,
        end_date AS endDate,
        status_code AS statusCode,
        created_at AS createdAt
      FROM subscriptions
      WHERE athlete_id = ?
      ORDER BY end_date DESC, id DESC
    `)
    .all(athleteId) as SqlRow[]).map(
    (row): SubscriptionRecord => ({
      id: String(row.id),
      planCode: String(row.planCode),
      startDate: String(row.startDate),
      endDate: String(row.endDate),
      statusCode: String(row.statusCode) as SubscriptionRecord['statusCode'],
      createdAt: String(row.createdAt),
    }),
  );

  return {
    ...mapAthleteSummary(athleteRow),
    activeBookings,
    bookingHistory,
    visitHistory,
    payments,
    subscriptionHistory,
  };
};

export const createAthleteRecord = (name: string, statusCode: string, joinDate: string): number => {
  const result = db
    .prepare(`
      INSERT INTO athletes (name, status_code, join_date)
      VALUES (?, ?, ?)
    `)
    .run(name, statusCode, joinDate);

  return Number(result.lastInsertRowid);
};

export const updateAthleteFields = (athleteId: number, updates: { name?: string; statusCode?: string }): void => {
  const fields: string[] = [];
  const values: Array<string | number> = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }

  if (updates.statusCode !== undefined) {
    fields.push('status_code = ?');
    values.push(updates.statusCode);
  }

  if (!fields.length) {
    return;
  }

  values.push(athleteId);
  db.prepare(`UPDATE athletes SET ${fields.join(', ')} WHERE id = ?`).run(...values);
};

export const getLatestSubscriptionId = (athleteId: number): number | null => {
  const row = db
    .prepare(`
      SELECT id
      FROM subscriptions
      WHERE athlete_id = ?
      ORDER BY
        CASE status_code
          WHEN '${ACTIVE_SUBSCRIPTION_STATUS_CODE}' THEN 0
          WHEN '${EXPIRED_SUBSCRIPTION_STATUS_CODE}' THEN 1
          ELSE 2
        END,
        end_date DESC,
        id DESC
      LIMIT 1
    `)
    .get(athleteId) as { id?: number } | undefined;

  return row?.id ?? null;
};

export const updateSubscriptionPlan = (subscriptionId: number, planCode: string): void => {
  db.prepare(`
    UPDATE subscriptions
    SET plan_code = ?
    WHERE id = ?
  `).run(planCode, subscriptionId);
};

export const createSubscription = (
  athleteId: number,
  planCode: string,
  startDate: string,
  endDate: string,
  statusCode: string,
  createdAt: string,
): number => {
  const result = db.prepare(`
    INSERT INTO subscriptions (athlete_id, plan_code, start_date, end_date, status_code, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(athleteId, planCode, startDate, endDate, statusCode, createdAt);

  return Number(result.lastInsertRowid);
};

export const getAthleteDependencyCounts = (athleteId: number) =>
  db
    .prepare(`
      SELECT
        (SELECT COUNT(*) FROM bookings WHERE athlete_id = ?) AS bookingsCount,
        (
          SELECT COUNT(*)
          FROM payments p
          JOIN subscriptions s ON s.id = p.subscription_id
          WHERE s.athlete_id = ?
        ) AS paymentsCount,
        (SELECT COUNT(*) FROM visits WHERE athlete_id = ?) AS visitsCount,
        (SELECT COUNT(*) FROM subscriptions WHERE athlete_id = ?) AS subscriptionsCount
    `)
    .get(athleteId, athleteId, athleteId, athleteId) as {
    bookingsCount: number;
    paymentsCount: number;
    visitsCount: number;
    subscriptionsCount: number;
  };

export const deleteAthleteRecord = (athleteId: number): void => {
  db.prepare('DELETE FROM athletes WHERE id = ?').run(athleteId);
};

export const getActiveSubscriptionForAthlete = (athleteId: number) =>
  db
    .prepare(`
      SELECT id, end_date AS endDate
      FROM subscriptions
      WHERE athlete_id = ? AND status_code = ?
      ORDER BY end_date DESC, id DESC
      LIMIT 1
    `)
    .get(athleteId, ACTIVE_SUBSCRIPTION_STATUS_CODE) as { id?: number; endDate?: string } | undefined;

export const updateSubscriptionStatus = (subscriptionId: number, statusCode: string): void => {
  db.prepare(`
    UPDATE subscriptions
    SET status_code = ?
    WHERE id = ?
  `).run(statusCode, subscriptionId);
};

export const createPaymentRecord = (
  subscriptionId: number,
  amountCents: number,
  paidAt: string,
  paymentTypeCode: string,
): void => {
  db.prepare(`
    INSERT INTO payments (subscription_id, amount_cents, paid_at, payment_type_code)
    VALUES (?, ?, ?, ?)
  `).run(subscriptionId, amountCents, paidAt, paymentTypeCode);
};

export const createInitialSubscriptionForAthlete = (
  athleteId: number,
  planCode: string,
  defaultSubscriptionStatusCode: string,
): void => {
  const today = isoDate(new Date());
  createSubscription(
    athleteId,
    planCode,
    today,
    addMonths(today, 1),
    defaultSubscriptionStatusCode,
    isoTimestamp(new Date()),
  );
};

export const cancelActiveSubscription = (subscriptionId: number): void => {
  updateSubscriptionStatus(subscriptionId, CANCELLED_SUBSCRIPTION_STATUS_CODE);
};
