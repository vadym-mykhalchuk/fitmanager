import type { Coach, CoachScheduleSlot, CoachScheduleSlotPayload } from '../../shared/types.js';
import { db } from '../db.js';
import type { SqlRow } from '../lib/types.js';
import { mapScheduleSlot } from './common.js';

const getCoachScheduleMap = (): Map<number, CoachScheduleSlot[]> => {
  const rows = db
    .prepare(`
      SELECT
        id,
        coach_id AS coachId,
        day_of_week AS dayOfWeek,
        start_time AS startTime,
        end_time AS endTime
      FROM coach_schedule
      ORDER BY coach_id, day_of_week, start_time
    `)
    .all() as Array<SqlRow & { coachId: number }>;

  const map = new Map<number, CoachScheduleSlot[]>();

  for (const row of rows) {
    const coachId = Number(row.coachId);
    const current = map.get(coachId) ?? [];
    current.push(mapScheduleSlot(row));
    map.set(coachId, current);
  }

  return map;
};

export const listCoaches = (): Coach[] => {
  const rows = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.specialty,
        c.rating,
        COUNT(DISTINCT CASE WHEN COALESCE(bs.is_current, 0) = 1 THEN b.athlete_id END) AS uniqueClientsCount
      FROM coaches c
      LEFT JOIN workouts w ON w.coach_id = c.id
      LEFT JOIN bookings b ON b.workout_id = w.id
      LEFT JOIN booking_statuses bs ON bs.code = b.status_code
      GROUP BY c.id
      ORDER BY c.name
    `)
    .all() as SqlRow[];

  const scheduleMap = getCoachScheduleMap();

  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    specialty: String(row.specialty),
    rating: Number(row.rating),
    uniqueClientsCount: Number(row.uniqueClientsCount ?? 0),
    scheduleSlots: scheduleMap.get(Number(row.id)) ?? [],
  }));
};

export const getCoachById = (coachId: number): Coach | null => listCoaches().find((coach) => coach.id === String(coachId)) ?? null;

export const ensureCoachExists = (coachId: number): boolean => {
  const row = db.prepare('SELECT 1 AS ok FROM coaches WHERE id = ?').get(coachId) as { ok?: number } | undefined;
  return Boolean(row?.ok);
};

export const createCoachRecord = (name: string, specialty: string): number => {
  const result = db
    .prepare(`
      INSERT INTO coaches (name, specialty, rating)
      VALUES (?, ?, 5)
    `)
    .run(name, specialty);

  return Number(result.lastInsertRowid);
};

export const updateCoachFields = (
  coachId: number,
  updates: { name?: string; specialty?: string; rating?: number },
): void => {
  const entries = Object.entries(updates).filter(([, value]) => value !== undefined);
  if (!entries.length) {
    return;
  }

  const setClause = entries.map(([key]) => `${key} = ?`).join(', ');
  const values = entries.map(([, value]) => value);

  db.prepare(`UPDATE coaches SET ${setClause} WHERE id = ?`).run(...values, coachId);
};

export const replaceCoachSchedule = (coachId: number, scheduleSlots: CoachScheduleSlotPayload[]): void => {
  db.prepare('DELETE FROM coach_schedule WHERE coach_id = ?').run(coachId);

  if (!scheduleSlots.length) {
    return;
  }

  const statement = db.prepare(`
    INSERT INTO coach_schedule (coach_id, day_of_week, start_time, end_time)
    VALUES (?, ?, ?, ?)
  `);

  for (const slot of scheduleSlots) {
    statement.run(coachId, slot.dayOfWeek, slot.startTime, slot.endTime);
  }
};

export const countCoachWorkoutDependencies = (coachId: number): number => {
  const row = db.prepare('SELECT COUNT(*) AS count FROM workouts WHERE coach_id = ?').get(coachId) as { count: number };
  return row.count;
};

export const deleteCoachRecord = (coachId: number): void => {
  db.prepare('DELETE FROM coaches WHERE id = ?').run(coachId);
};
