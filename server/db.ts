import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const SCHEMA_VERSION = '5';
const KNOWN_BUSINESS_TABLES = [
  'membership_plans',
  'payment_types',
  'athlete_statuses',
  'workout_types',
  'workout_intensities',
  'booking_statuses',
  'subscription_statuses',
  'reminder_methods',
  'reminder_offsets',
  'athletes',
  'coaches',
  'coach_schedule',
  'workouts',
  'bookings',
  'subscriptions',
  'payments',
  'visits',
] as const;

const KNOWN_TECHNICAL_TABLES = ['app_meta', 'settings', 'legacy_coach_availability_backup'] as const;
const KNOWN_TABLES = [...KNOWN_BUSINESS_TABLES, ...KNOWN_TECHNICAL_TABLES] as const;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_DATA_DIR = path.join(ROOT_DIR, 'server', 'data');
const DATABASE_PATH = process.env.FITMANAGER_DB_PATH
  ? path.resolve(process.env.FITMANAGER_DB_PATH)
  : path.join(DEFAULT_DATA_DIR, 'fitmanager.sqlite');
const DATA_DIR = path.dirname(DATABASE_PATH);
const SCHEMA_PATH = path.join(ROOT_DIR, 'server', 'schema.sql');
const SEED_PATH = path.join(ROOT_DIR, 'server', 'seed.sql');
const MIGRATIONS_DIR = path.join(ROOT_DIR, 'server', 'migrations');
const MIGRATIONS = [
  {
    from: '2',
    to: '3',
    path: path.join(MIGRATIONS_DIR, '002_to_003.sql'),
  },
  {
    from: '3',
    to: '4',
    path: path.join(MIGRATIONS_DIR, '003_to_004.sql'),
  },
  {
    from: '4',
    to: '5',
    path: path.join(MIGRATIONS_DIR, '004_to_005.sql'),
  },
] as const;

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(DATABASE_PATH);

db.pragma(process.env.NODE_ENV === 'test' ? 'journal_mode = DELETE' : 'journal_mode = WAL');
db.pragma('foreign_keys = ON');

const readSqlFile = (filePath: string): string => fs.readFileSync(filePath, 'utf8');

const tableExists = (tableName: string): boolean => {
  const row = db
    .prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table' AND name = ?
    `)
    .get(tableName) as { name?: string } | undefined;

  return Boolean(row?.name);
};

const getCurrentSchemaVersion = (): string | null => {
  if (!tableExists('app_meta')) {
    return null;
  }

  const row = db
    .prepare(`
      SELECT value
      FROM app_meta
      WHERE key = 'schemaVersion'
    `)
    .get() as { value?: string } | undefined;

  return row?.value ?? null;
};

const ensureAppMetaTable = (): void => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
};

const setSchemaVersion = (version: string): void => {
  ensureAppMetaTable();
  db.prepare(`
    INSERT INTO app_meta (key, value)
    VALUES ('schemaVersion', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(version);
};

const hasExistingKnownTables = (): boolean => KNOWN_TABLES.some((tableName) => tableExists(tableName));

export const runInTransaction = <T>(fn: () => T): T => {
  const transaction = db.transaction(fn);
  return transaction();
};

const bootstrapDatabase = (): void => {
  db.exec(readSqlFile(SCHEMA_PATH));
  db.exec(readSqlFile(SEED_PATH));
  setSchemaVersion(SCHEMA_VERSION);
};

const inferLegacySchemaVersion = (): string | null => {
  if (tableExists('subscription_statuses')) {
    return '5';
  }

  if (tableExists('subscriptions') || tableExists('coach_schedule')) {
    return '4';
  }

  if (tableExists('payment_types')) {
    return '3';
  }

  if (tableExists('membership_plans') || tableExists('booking_statuses') || tableExists('payments')) {
    return '2';
  }

  return null;
};

const ensureMigrationFrom3To4IsSafe = (): void => {
  if (!tableExists('workouts') || !tableExists('athletes')) {
    return;
  }

  const invalidWorkout = db
    .prepare(`
      SELECT id, scheduled_date, time_range
      FROM workouts
      WHERE scheduled_date NOT GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
         OR replace(time_range, ' ', '') NOT GLOB '[0-9][0-9]:[0-9][0-9]-[0-9][0-9]:[0-9][0-9]'
      LIMIT 1
    `)
    .get() as
    | {
        id: number;
        scheduled_date: string;
        time_range: string;
      }
    | undefined;

  if (invalidWorkout) {
    throw new Error(
      `Міграція 003_to_004 зупинена: workout #${invalidWorkout.id} має непідтримуваний формат date/time (${invalidWorkout.scheduled_date} / ${invalidWorkout.time_range}). Виправ запис вручну або виконай "npm run db:reset".`,
    );
  }

  const invalidAthleteStatus = db
    .prepare(`
      SELECT DISTINCT status
      FROM athletes
      WHERE status NOT IN ('Активний', 'Неактивний')
      LIMIT 1
    `)
    .get() as { status?: string } | undefined;

  if (invalidAthleteStatus?.status) {
    throw new Error(
      `Міграція 003_to_004 зупинена: знайдено невідомий athlete status "${invalidAthleteStatus.status}". Виправ довідник або виконай "npm run db:reset".`,
    );
  }

  const invalidIntensity = db
    .prepare(`
      SELECT DISTINCT intensity
      FROM workouts
      WHERE intensity NOT IN ('High', 'Medium', 'Low')
      LIMIT 1
    `)
    .get() as { intensity?: string } | undefined;

  if (invalidIntensity?.intensity) {
    throw new Error(
      `Міграція 003_to_004 зупинена: знайдено невідомий workout intensity "${invalidIntensity.intensity}". Виправ довідник або виконай "npm run db:reset".`,
    );
  }
};

const validateMigration = (fromVersion: string, toVersion: string): void => {
  if (fromVersion === '3' && toVersion === '4') {
    ensureMigrationFrom3To4IsSafe();
  }
};

const applyMigration = (fromVersion: string, migrationPath: string, toVersion: string): void => {
  validateMigration(fromVersion, toVersion);

  runInTransaction(() => {
    db.exec(readSqlFile(migrationPath));
    setSchemaVersion(toVersion);
  });
};

const migrateDatabase = (fromVersion: string): void => {
  let currentVersion = fromVersion;

  while (currentVersion !== SCHEMA_VERSION) {
    const migration = MIGRATIONS.find((item) => item.from === currentVersion);
    if (!migration) {
      throw new Error(
        `Невідома версія схеми БД: ${currentVersion}. Щоб явно пересоздати базу, запусти "npm run db:reset".`,
      );
    }

    applyMigration(currentVersion, migration.path, migration.to);
    currentVersion = migration.to;
  }
};

const currentSchemaVersion = getCurrentSchemaVersion();

if (currentSchemaVersion === null) {
  const inferredLegacyVersion = hasExistingKnownTables() ? inferLegacySchemaVersion() : null;

  if (inferredLegacyVersion === null) {
    bootstrapDatabase();
  } else {
    setSchemaVersion(inferredLegacyVersion);
    if (inferredLegacyVersion !== SCHEMA_VERSION) {
      migrateDatabase(inferredLegacyVersion);
    }
  }
} else if (currentSchemaVersion !== SCHEMA_VERSION) {
  migrateDatabase(currentSchemaVersion);
}

db.exec(readSqlFile(SCHEMA_PATH));

export const getDatabasePath = (): string => DATABASE_PATH;
export const closeDatabase = (): void => {
  db.close();
};
