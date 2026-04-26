import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

type TestServer = {
  client: ReturnType<typeof request>;
  dbPath: string;
  dispose: () => Promise<void>;
};

type CreateTestServerOptions = {
  nodeEnv?: string;
  setupDatabase?: (dbPath: string) => Promise<void> | void;
};

const createLegacyV4Database = (dbPath: string): void => {
  const legacyDb = new Database(dbPath);
  legacyDb.pragma('foreign_keys = ON');

  legacyDb.exec(`
    CREATE TABLE app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT INTO app_meta (key, value) VALUES ('schemaVersion', '4');

    CREATE TABLE membership_plans (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      monthly_price_cents INTEGER NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE payment_types (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL,
      is_default_new INTEGER NOT NULL,
      is_default_renewal INTEGER NOT NULL
    );

    CREATE TABLE athlete_statuses (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL,
      allows_access INTEGER NOT NULL
    );

    CREATE TABLE workout_types (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE workout_intensities (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE booking_statuses (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL,
      is_current INTEGER NOT NULL,
      is_history INTEGER NOT NULL,
      is_default_new INTEGER NOT NULL,
      can_reactivate INTEGER NOT NULL
    );

    CREATE TABLE reminder_methods (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE reminder_offsets (
      code TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      minutes_before INTEGER NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE athletes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status_code TEXT NOT NULL,
      join_date TEXT NOT NULL,
      FOREIGN KEY (status_code) REFERENCES athlete_statuses (code) ON DELETE RESTRICT
    );

    CREATE TABLE subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id INTEGER NOT NULL,
      plan_code TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (athlete_id) REFERENCES athletes (id) ON DELETE RESTRICT,
      FOREIGN KEY (plan_code) REFERENCES membership_plans (code) ON DELETE RESTRICT
    );

    CREATE TABLE payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id INTEGER NOT NULL,
      amount_cents INTEGER NOT NULL,
      plan_code TEXT NOT NULL,
      paid_at TEXT NOT NULL,
      payment_type_code TEXT NOT NULL,
      FOREIGN KEY (athlete_id) REFERENCES athletes (id) ON DELETE RESTRICT,
      FOREIGN KEY (payment_type_code) REFERENCES payment_types (code) ON DELETE RESTRICT
    );

    INSERT INTO membership_plans (code, display_name, monthly_price_cents, sort_order, is_active) VALUES
      ('PRO', 'PRO', 120000, 1, 1);

    INSERT INTO payment_types (code, display_name, sort_order, is_active, is_default_new, is_default_renewal) VALUES
      ('renewal', 'Продовження', 1, 1, 0, 1);

    INSERT INTO athlete_statuses (code, display_name, sort_order, is_active, allows_access) VALUES
      ('active', 'Активний', 1, 1, 1);

    INSERT INTO workout_types (code, display_name, sort_order, is_active) VALUES
      ('strength', 'Силове', 1, 1);

    INSERT INTO workout_intensities (code, display_name, sort_order, is_active) VALUES
      ('high', 'Висока', 1, 1);

    INSERT INTO booking_statuses (code, display_name, sort_order, is_active, is_current, is_history, is_default_new, can_reactivate) VALUES
      ('booked', 'Записано', 1, 1, 1, 0, 1, 0);

    INSERT INTO reminder_methods (code, display_name, sort_order, is_active) VALUES
      ('push', 'Push', 1, 1);

    INSERT INTO reminder_offsets (code, display_name, minutes_before, sort_order, is_active) VALUES
      ('15m', 'За 15 хв', 15, 1, 1);

    INSERT INTO athletes (id, name, status_code, join_date) VALUES
      (1, 'Міграційний Атлет', 'active', '2026-04-01');

    INSERT INTO subscriptions (id, athlete_id, plan_code, start_date, end_date, status, created_at) VALUES
      (1, 1, 'PRO', '2026-04-01', '2026-05-01', 'active', '2026-04-01T09:00:00Z');

    INSERT INTO payments (id, athlete_id, amount_cents, plan_code, paid_at, payment_type_code) VALUES
      (1, 1, 120000, 'PRO', '2026-04-01T09:10:00Z', 'renewal');
  `);

  legacyDb.close();
};

const createTestServer = async (options: CreateTestServerOptions = {}): Promise<TestServer> => {
  const { nodeEnv = 'test', setupDatabase } = options;
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fitmanager-api-'));
  const dbPath = path.join(tempDir, 'fitmanager.sqlite');

  if (setupDatabase) {
    await setupDatabase(dbPath);
  }

  process.env.NODE_ENV = nodeEnv;
  process.env.FITMANAGER_DB_PATH = dbPath;

  vi.resetModules();

  const { createApp } = await import('../../server/app.ts');
  const { closeDatabase } = await import('../../server/db.ts');

  return {
    client: request(createApp()),
    dbPath,
    dispose: async () => {
      closeDatabase();
      delete process.env.FITMANAGER_DB_PATH;
      delete process.env.NODE_ENV;
      await fs.rm(tempDir, { recursive: true, force: true });
    },
  };
};

describe('FitManager API', () => {
  it('creates a new athlete with an initial subscription', async () => {
    const server = await createTestServer();

    try {
      const beforeList = await server.client.get('/api/athletes').expect(200);

      const createResponse = await server.client.post('/api/athletes').send({
        name: 'Тестовий Атлет',
        planCode: 'BASIC',
        statusCode: 'active',
      });

      expect(createResponse.status).toBe(201);
      expect(createResponse.body.name).toBe('Тестовий Атлет');
      expect(createResponse.body.currentPlanCode).toBe('BASIC');
      expect(createResponse.body.currentSubscriptionEndDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(createResponse.body.subscriptionHistory).toHaveLength(1);
      expect(createResponse.body.payments).toHaveLength(0);

      const afterList = await server.client.get('/api/athletes').expect(200);
      expect(afterList.body).toHaveLength(beforeList.body.length + 1);

      const detailsResponse = await server.client
        .get(`/api/athletes/${createResponse.body.id}/details`)
        .expect(200);

      expect(detailsResponse.body.name).toBe('Тестовий Атлет');
      expect(detailsResponse.body.subscriptionHistory).toHaveLength(1);
    } finally {
      await server.dispose();
    }
  });

  it('renews an athlete and records a payment', async () => {
    const server = await createTestServer();

    try {
      const beforeDetails = await server.client.get('/api/athletes/1/details').expect(200);

      const renewResponse = await server.client.post('/api/athletes/1/renew').send({
        planCode: 'PRO',
        months: 3,
      });

      expect(renewResponse.status).toBe(200);
      expect(renewResponse.body.currentPlanCode).toBe('PRO');
      expect(renewResponse.body.subscriptionHistory).toHaveLength(
        beforeDetails.body.subscriptionHistory.length + 1,
      );
      expect(renewResponse.body.payments).toHaveLength(beforeDetails.body.payments.length + 1);
      expect(
        renewResponse.body.payments[renewResponse.body.payments.length - 1].amountCents,
      ).toBeGreaterThan(0);
    } finally {
      await server.dispose();
    }
  });

  it('rejects duplicate workout bookings and capacity overflow', async () => {
    const server = await createTestServer();

    try {
      const coachesResponse = await server.client.get('/api/coaches').expect(200);
      const athletesResponse = await server.client.get('/api/athletes').expect(200);

      const coachId = coachesResponse.body[0].id;
      const [athleteA, athleteB] = athletesResponse.body;

      const createWorkoutResponse = await server.client.post('/api/workouts').send({
        className: 'Тестове тренування',
        coachId,
        startsAt: '2026-05-01T09:00:00Z',
        endsAt: '2026-05-01T10:00:00Z',
        capacity: 1,
        typeCode: 'strength',
        intensityCode: 'high',
      });

      expect(createWorkoutResponse.status).toBe(201);
      const createdWorkout = createWorkoutResponse.body.find(
        (item: { className: string }) => item.className === 'Тестове тренування',
      );

      expect(createdWorkout).toBeTruthy();

      await server.client
        .post(`/api/workouts/${createdWorkout.id}/bookings`)
        .send({ athleteId: athleteA.id })
        .expect(201);

      await server.client
        .post(`/api/workouts/${createdWorkout.id}/bookings`)
        .send({ athleteId: athleteA.id })
        .expect(409);

      await server.client
        .post(`/api/workouts/${createdWorkout.id}/bookings`)
        .send({ athleteId: athleteB.id })
        .expect(409);
    } finally {
      await server.dispose();
    }
  });

  it('blocks deleting entities that already have dependencies', async () => {
    const server = await createTestServer();

    try {
      const [coachResponse, workoutResponse, athleteResponse] = await Promise.all([
        server.client.delete('/api/coaches/1'),
        server.client.delete('/api/workouts/1'),
        server.client.delete('/api/athletes/1'),
      ]);

      expect(coachResponse.status).toBe(409);
      expect(workoutResponse.status).toBe(409);
      expect(athleteResponse.status).toBe(409);
    } finally {
      await server.dispose();
    }
  });

  it('returns clear 400 and 404 responses for invalid athletes, workouts, and settings payloads', async () => {
    const server = await createTestServer();

    try {
      await server.client.get('/api/athletes/not-a-number/details').expect(400);
      await server.client.get('/api/athletes/999/details').expect(404);

      await server.client
        .post('/api/workouts')
        .send({
          className: ' ',
          coachId: '999',
          startsAt: 'bad-date',
          endsAt: '2026-05-01T10:00:00Z',
          capacity: 0,
          typeCode: 'unknown',
          intensityCode: 'unknown',
        })
        .expect(400);

      await server.client.delete('/api/workouts/999').expect(404);

      await server.client.patch('/api/settings').send({ clubName: '   ' }).expect(400);
      await server.client.patch('/api/settings').send({ contactEmail: 'not-an-email' }).expect(400);
      await server.client.patch('/api/settings').send({ expirationThreshold: 0 }).expect(400);

      const settingsResponse = await server.client.patch('/api/settings').send({
        clubName: '  FitManager Campus  ',
        contactEmail: '  admin@fit.ua  ',
        address: '  вул. Тестова, 10  ',
        currentPlan: '  ENTERPRISE  ',
      });

      expect(settingsResponse.status).toBe(200);
      expect(settingsResponse.body).toMatchObject({
        clubName: 'FitManager Campus',
        contactEmail: 'admin@fit.ua',
        address: 'вул. Тестова, 10',
        currentPlan: 'ENTERPRISE',
      });
    } finally {
      await server.dispose();
    }
  });

  it('does not expose /api/meta in production mode', async () => {
    const server = await createTestServer({ nodeEnv: 'production' });

    try {
      await server.client.get('/api/meta').expect(404);
    } finally {
      await server.dispose();
    }
  });

  it('bootstraps a clean database on first startup', async () => {
    const server = await createTestServer();

    try {
      await server.client.get('/api/dashboard').expect(200);
      await expect(fs.access(server.dbPath)).resolves.toBeUndefined();

      const { db } = await import('../../server/db.ts');
      const schemaVersion = db
        .prepare(
          `
          SELECT value
          FROM app_meta
          WHERE key = 'schemaVersion'
        `,
        )
        .get() as { value: string };

      expect(schemaVersion.value).toBe('5');
    } finally {
      await server.dispose();
    }
  });

  it('migrates a legacy v4 database to the current schema on startup', async () => {
    const server = await createTestServer({ setupDatabase: createLegacyV4Database });

    try {
      const paymentsResponse = await server.client.get('/api/payments').expect(200);
      expect(paymentsResponse.body).toHaveLength(1);
      expect(paymentsResponse.body[0]).toMatchObject({
        athleteName: 'Міграційний Атлет',
        amountCents: 120000,
        paymentTypeCode: 'renewal',
      });

      const { db } = await import('../../server/db.ts');
      const schemaVersion = db
        .prepare(
          `
          SELECT value
          FROM app_meta
          WHERE key = 'schemaVersion'
        `,
        )
        .get() as { value: string };
      const subscriptionColumns = (
        db.prepare(`PRAGMA table_info(subscriptions)`).all() as Array<{ name: string }>
      ).map((column) => column.name);

      expect(schemaVersion.value).toBe('5');
      expect(subscriptionColumns).toContain('status_code');
      expect(subscriptionColumns).not.toContain('status');
    } finally {
      await server.dispose();
    }
  });
});
