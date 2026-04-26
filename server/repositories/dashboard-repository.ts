import type { DashboardData } from '../../shared/types.js';
import { db } from '../db.js';
import { weekdayLabels } from '../lib/constants.js';
import type { SqlRow } from '../lib/types.js';
import { dateWithOffset, isoDate } from '../lib/validation.js';
import {
  latestSubscriptionField,
  mapAthleteSummary,
  mapWorkoutSummary,
  workoutSummarySelect,
} from './common.js';

const getReferenceDate = (): string => {
  const today = isoDate(new Date());
  const row = db
    .prepare(
      `
    SELECT MAX(date_value) AS dateValue
    FROM (
      SELECT MAX(substr(starts_at, 1, 10)) AS date_value
      FROM workouts
      WHERE substr(starts_at, 1, 10) <= ?
      UNION ALL
      SELECT MAX(substr(visited_at, 1, 10)) AS date_value
      FROM visits
      WHERE substr(visited_at, 1, 10) <= ?
      UNION ALL
      SELECT MAX(substr(paid_at, 1, 10)) AS date_value
      FROM payments
      WHERE substr(paid_at, 1, 10) <= ?
    )
  `,
    )
    .get(today, today, today) as { dateValue: string | null };

  return row.dateValue ?? today;
};

export const getDashboard = (): DashboardData => {
  const referenceDate = getReferenceDate();
  const referenceMonth = referenceDate.slice(0, 7);

  const activeAthletesRow = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM athletes a
      JOIN athlete_statuses s ON s.code = a.status_code
      WHERE s.allows_access = 1
        AND EXISTS (
          SELECT 1
          FROM subscriptions sub
          JOIN subscription_statuses ss ON ss.code = sub.status_code
          WHERE sub.athlete_id = a.id
            AND ss.is_current = 1
            AND sub.end_date >= ?
        )
    `,
    )
    .get(referenceDate) as { total: number };

  const revenueRow = db
    .prepare(
      `
      SELECT COALESCE(SUM(amount_cents), 0) AS total
      FROM payments
      WHERE substr(paid_at, 1, 7) = ?
    `,
    )
    .get(referenceMonth) as { total: number };

  const visitsTodayRow = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM visits
      WHERE substr(visited_at, 1, 10) = ?
    `,
    )
    .get(referenceDate) as { total: number };

  const workoutsTodayRow = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM workouts
      WHERE substr(starts_at, 1, 10) = ?
    `,
    )
    .get(referenceDate) as { total: number };

  const visitsByDate = new Map(
    (
      db
        .prepare(
          `
        SELECT substr(visited_at, 1, 10) AS day, COUNT(*) AS total
        FROM visits
        WHERE substr(visited_at, 1, 10) BETWEEN ? AND ?
        GROUP BY substr(visited_at, 1, 10)
      `,
        )
        .all(dateWithOffset(referenceDate, -6), referenceDate) as Array<{
        day: string;
        total: number;
      }>
    ).map((row) => [row.day, row.total]),
  );

  const workoutsByDate = new Map(
    (
      db
        .prepare(
          `
        SELECT substr(starts_at, 1, 10) AS day, COUNT(*) AS total
        FROM workouts
        WHERE substr(starts_at, 1, 10) BETWEEN ? AND ?
        GROUP BY substr(starts_at, 1, 10)
      `,
        )
        .all(dateWithOffset(referenceDate, -6), referenceDate) as Array<{
        day: string;
        total: number;
      }>
    ).map((row) => [row.day, row.total]),
  );

  const activityData = Array.from({ length: 7 }, (_, index) => {
    const date = dateWithOffset(referenceDate, index - 6);
    const weekday = weekdayLabels[new Date(`${date}T00:00:00Z`).getUTCDay()];
    return {
      name: weekday,
      date,
      visits: visitsByDate.get(date) ?? 0,
      workouts: workoutsByDate.get(date) ?? 0,
    };
  });

  const recentCheckins = (
    db
      .prepare(
        `
      SELECT
        a.id,
        a.name,
        a.status_code AS statusCode,
        a.join_date AS joinDate,
        ${latestSubscriptionField('a', 's.plan_code')} AS currentPlanCode,
        ${latestSubscriptionField('a', 's.end_date')} AS currentSubscriptionEndDate,
        MAX(v.visited_at) AS lastVisit
      FROM visits v
      JOIN athletes a ON a.id = v.athlete_id
      GROUP BY a.id
      ORDER BY MAX(v.visited_at) DESC
      LIMIT 4
    `,
      )
      .all() as SqlRow[]
  ).map(mapAthleteSummary);

  const upcomingWorkouts = (
    db
      .prepare(
        `
      ${workoutSummarySelect}
      WHERE w.ends_at >= ?
      GROUP BY w.id
      ORDER BY w.starts_at, w.ends_at
      LIMIT 4
    `,
      )
      .all(`${referenceDate}T00:00:00Z`) as SqlRow[]
  ).map(mapWorkoutSummary);

  return {
    referenceDate,
    stats: {
      activeAthletes: activeAthletesRow.total,
      monthlyRevenueCents: revenueRow.total,
      visitsToday: visitsTodayRow.total,
      workoutsToday: workoutsTodayRow.total,
    },
    activityData,
    recentCheckins,
    upcomingWorkouts,
  };
};
