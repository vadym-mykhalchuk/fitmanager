PRAGMA foreign_keys = ON;

-- Technical / appendix tables: schema metadata
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Reference / lookup tables
CREATE TABLE IF NOT EXISTS membership_plans (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  monthly_price_cents INTEGER NOT NULL CHECK (monthly_price_cents >= 0),
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS payment_types (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_default_new INTEGER NOT NULL DEFAULT 0 CHECK (is_default_new IN (0, 1)),
  is_default_renewal INTEGER NOT NULL DEFAULT 0 CHECK (is_default_renewal IN (0, 1))
);

CREATE UNIQUE INDEX IF NOT EXISTS payment_types_one_default_new
  ON payment_types (is_default_new)
  WHERE is_default_new = 1;

CREATE UNIQUE INDEX IF NOT EXISTS payment_types_one_default_renewal
  ON payment_types (is_default_renewal)
  WHERE is_default_renewal = 1;

CREATE TABLE IF NOT EXISTS athlete_statuses (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  allows_access INTEGER NOT NULL DEFAULT 0 CHECK (allows_access IN (0, 1))
);

CREATE TABLE IF NOT EXISTS workout_types (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS workout_intensities (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS booking_statuses (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1)),
  is_history INTEGER NOT NULL DEFAULT 0 CHECK (is_history IN (0, 1)),
  is_default_new INTEGER NOT NULL DEFAULT 0 CHECK (is_default_new IN (0, 1)),
  can_reactivate INTEGER NOT NULL DEFAULT 0 CHECK (can_reactivate IN (0, 1))
);

CREATE UNIQUE INDEX IF NOT EXISTS booking_statuses_one_default_new
  ON booking_statuses (is_default_new)
  WHERE is_default_new = 1;

CREATE TABLE IF NOT EXISTS subscription_statuses (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1)),
  is_history INTEGER NOT NULL DEFAULT 0 CHECK (is_history IN (0, 1)),
  is_default_new INTEGER NOT NULL DEFAULT 0 CHECK (is_default_new IN (0, 1))
);

CREATE UNIQUE INDEX IF NOT EXISTS subscription_statuses_one_default_new
  ON subscription_statuses (is_default_new)
  WHERE is_default_new = 1;

CREATE TABLE IF NOT EXISTS reminder_methods (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS reminder_offsets (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  minutes_before INTEGER NOT NULL CHECK (minutes_before >= 0),
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- Core business tables
CREATE TABLE IF NOT EXISTS athletes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  status_code TEXT NOT NULL,
  join_date TEXT NOT NULL CHECK (join_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  FOREIGN KEY (status_code) REFERENCES athlete_statuses (code) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS coaches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  specialty TEXT NOT NULL CHECK (length(trim(specialty)) > 0),
  rating REAL NOT NULL DEFAULT 5 CHECK (rating BETWEEN 0 AND 5)
);

CREATE TABLE IF NOT EXISTS coach_schedule (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  coach_id INTEGER NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_time TEXT NOT NULL CHECK (start_time GLOB '[0-9][0-9]:[0-9][0-9]'),
  end_time TEXT NOT NULL CHECK (end_time GLOB '[0-9][0-9]:[0-9][0-9]'),
  UNIQUE (coach_id, day_of_week, start_time, end_time),
  CHECK (start_time < end_time),
  FOREIGN KEY (coach_id) REFERENCES coaches (id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS workouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_name TEXT NOT NULL CHECK (length(trim(class_name)) > 0),
  coach_id INTEGER NOT NULL,
  starts_at TEXT NOT NULL CHECK (starts_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  ends_at TEXT NOT NULL CHECK (ends_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  type_code TEXT NOT NULL,
  intensity_code TEXT NOT NULL,
  CHECK (starts_at < ends_at),
  FOREIGN KEY (coach_id) REFERENCES coaches (id) ON DELETE RESTRICT,
  FOREIGN KEY (type_code) REFERENCES workout_types (code) ON DELETE RESTRICT,
  FOREIGN KEY (intensity_code) REFERENCES workout_intensities (code) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  workout_id INTEGER NOT NULL,
  status_code TEXT NOT NULL,
  booked_at TEXT NOT NULL CHECK (booked_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  reminder_method_code TEXT,
  reminder_offset_code TEXT,
  UNIQUE (athlete_id, workout_id),
  FOREIGN KEY (athlete_id) REFERENCES athletes (id) ON DELETE RESTRICT,
  FOREIGN KEY (workout_id) REFERENCES workouts (id) ON DELETE RESTRICT,
  FOREIGN KEY (status_code) REFERENCES booking_statuses (code) ON DELETE RESTRICT,
  FOREIGN KEY (reminder_method_code) REFERENCES reminder_methods (code) ON DELETE RESTRICT,
  FOREIGN KEY (reminder_offset_code) REFERENCES reminder_offsets (code) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  plan_code TEXT NOT NULL,
  start_date TEXT NOT NULL CHECK (start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  end_date TEXT NOT NULL CHECK (end_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status_code TEXT NOT NULL,
  created_at TEXT NOT NULL CHECK (created_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  CHECK (start_date <= end_date),
  FOREIGN KEY (athlete_id) REFERENCES athletes (id) ON DELETE RESTRICT,
  FOREIGN KEY (plan_code) REFERENCES membership_plans (code) ON DELETE RESTRICT,
  FOREIGN KEY (status_code) REFERENCES subscription_statuses (code) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_active_per_athlete
  ON subscriptions (athlete_id)
  WHERE status_code = 'active';

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  paid_at TEXT NOT NULL CHECK (paid_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  payment_type_code TEXT NOT NULL,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions (id) ON DELETE RESTRICT,
  FOREIGN KEY (payment_type_code) REFERENCES payment_types (code) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  workout_id INTEGER,
  visited_at TEXT NOT NULL CHECK (visited_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  FOREIGN KEY (athlete_id) REFERENCES athletes (id) ON DELETE RESTRICT,
  FOREIGN KEY (workout_id) REFERENCES workouts (id) ON DELETE RESTRICT
);

-- Technical / appendix tables: runtime settings and migration backup
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS legacy_coach_availability_backup (
  coach_id INTEGER PRIMARY KEY,
  availability_text TEXT NOT NULL,
  migrated_at TEXT NOT NULL CHECK (migrated_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  FOREIGN KEY (coach_id) REFERENCES coaches (id) ON DELETE RESTRICT
);
