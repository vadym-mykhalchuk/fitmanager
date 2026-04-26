CREATE TABLE IF NOT EXISTS legacy_coach_availability_backup (
  coach_id INTEGER PRIMARY KEY,
  availability_text TEXT NOT NULL,
  migrated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO legacy_coach_availability_backup (coach_id, availability_text, migrated_at)
SELECT
  id,
  availability,
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
FROM coaches;

CREATE TABLE membership_plans_v4 (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  monthly_price_cents INTEGER NOT NULL CHECK (monthly_price_cents >= 0),
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

INSERT INTO membership_plans_v4 (code, display_name, monthly_price_cents, sort_order, is_active)
SELECT
  code,
  display_name,
  monthly_price * 100,
  sort_order,
  is_active
FROM membership_plans;

CREATE TABLE athlete_statuses_v4 (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  allows_access INTEGER NOT NULL DEFAULT 0 CHECK (allows_access IN (0, 1))
);

INSERT INTO athlete_statuses_v4 (code, display_name, sort_order, is_active, allows_access) VALUES
  ('active', 'Активний', 1, 1, 1),
  ('inactive', 'Неактивний', 2, 1, 0);

CREATE TABLE workout_intensities_v4 (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

INSERT INTO workout_intensities_v4 (code, display_name, sort_order, is_active) VALUES
  ('high', 'ВИСОКА', 1, 1),
  ('medium', 'СЕРЕДНЯ', 2, 1),
  ('low', 'НИЗЬКА', 3, 1);

CREATE TABLE reminder_offsets_v4 (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  minutes_before INTEGER NOT NULL CHECK (minutes_before >= 0),
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

INSERT INTO reminder_offsets_v4 (code, display_name, minutes_before, sort_order, is_active)
SELECT
  code,
  display_name,
  minutes_before,
  sort_order,
  is_active
FROM reminder_offsets;

CREATE TABLE athletes_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  status_code TEXT NOT NULL,
  join_date TEXT NOT NULL CHECK (join_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  FOREIGN KEY (status_code) REFERENCES athlete_statuses_v4 (code) ON DELETE RESTRICT
);

INSERT INTO athletes_v4 (id, name, status_code, join_date)
SELECT
  id,
  name,
  CASE status
    WHEN 'Активний' THEN 'active'
    WHEN 'Неактивний' THEN 'inactive'
    ELSE 'inactive'
  END,
  join_date
FROM athletes;

CREATE TABLE coaches_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  specialty TEXT NOT NULL CHECK (length(trim(specialty)) > 0),
  rating REAL NOT NULL DEFAULT 5 CHECK (rating >= 0 AND rating <= 5)
);

INSERT INTO coaches_v4 (id, name, specialty, rating)
SELECT
  id,
  name,
  specialty,
  rating
FROM coaches;

CREATE TABLE coach_schedule_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  coach_id INTEGER NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_time TEXT NOT NULL CHECK (start_time GLOB '[0-9][0-9]:[0-9][0-9]'),
  end_time TEXT NOT NULL CHECK (end_time GLOB '[0-9][0-9]:[0-9][0-9]'),
  UNIQUE (coach_id, day_of_week, start_time, end_time),
  CHECK (start_time < end_time),
  FOREIGN KEY (coach_id) REFERENCES coaches_v4 (id) ON DELETE RESTRICT
);

CREATE TABLE workouts_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_name TEXT NOT NULL CHECK (length(trim(class_name)) > 0),
  coach_id INTEGER NOT NULL,
  starts_at TEXT NOT NULL CHECK (starts_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  ends_at TEXT NOT NULL CHECK (ends_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  type_code TEXT NOT NULL,
  intensity_code TEXT NOT NULL,
  CHECK (ends_at > starts_at),
  FOREIGN KEY (coach_id) REFERENCES coaches_v4 (id) ON DELETE RESTRICT,
  FOREIGN KEY (type_code) REFERENCES workout_types (code) ON DELETE RESTRICT,
  FOREIGN KEY (intensity_code) REFERENCES workout_intensities_v4 (code) ON DELETE RESTRICT
);

INSERT INTO workouts_v4 (id, class_name, coach_id, starts_at, ends_at, capacity, type_code, intensity_code)
SELECT
  id,
  class_name,
  coach_id,
  scheduled_date || 'T' || substr(replace(time_range, ' ', ''), 1, 5) || ':00Z',
  scheduled_date || 'T' || substr(replace(time_range, ' ', ''), 7, 5) || ':00Z',
  capacity,
  type,
  CASE intensity
    WHEN 'High' THEN 'high'
    WHEN 'Medium' THEN 'medium'
    WHEN 'Low' THEN 'low'
    ELSE 'medium'
  END
FROM workouts;

CREATE TABLE bookings_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  workout_id INTEGER NOT NULL,
  status_code TEXT NOT NULL,
  booked_at TEXT NOT NULL CHECK (booked_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  reminder_method_code TEXT,
  reminder_offset_code TEXT,
  UNIQUE (athlete_id, workout_id),
  FOREIGN KEY (athlete_id) REFERENCES athletes_v4 (id) ON DELETE RESTRICT,
  FOREIGN KEY (workout_id) REFERENCES workouts_v4 (id) ON DELETE RESTRICT,
  FOREIGN KEY (status_code) REFERENCES booking_statuses (code) ON DELETE RESTRICT,
  FOREIGN KEY (reminder_method_code) REFERENCES reminder_methods (code) ON DELETE RESTRICT,
  FOREIGN KEY (reminder_offset_code) REFERENCES reminder_offsets_v4 (code) ON DELETE RESTRICT
);

INSERT INTO bookings_v4 (id, athlete_id, workout_id, status_code, booked_at, reminder_method_code, reminder_offset_code)
SELECT
  id,
  athlete_id,
  workout_id,
  status,
  booked_at,
  reminder_method,
  reminder_offset
FROM bookings;

CREATE TABLE subscriptions_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  plan_code TEXT NOT NULL,
  start_date TEXT NOT NULL CHECK (start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  end_date TEXT NOT NULL CHECK (end_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status TEXT NOT NULL CHECK (status IN ('active', 'expired', 'cancelled')),
  created_at TEXT NOT NULL CHECK (created_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  CHECK (end_date >= start_date),
  FOREIGN KEY (athlete_id) REFERENCES athletes_v4 (id) ON DELETE RESTRICT,
  FOREIGN KEY (plan_code) REFERENCES membership_plans_v4 (code) ON DELETE RESTRICT
);

INSERT INTO subscriptions_v4 (athlete_id, plan_code, start_date, end_date, status, created_at)
SELECT
  id,
  plan,
  join_date,
  COALESCE(subscription_end_date, join_date),
  CASE
    WHEN subscription_end_date IS NOT NULL AND subscription_end_date < date('now') THEN 'expired'
    ELSE 'active'
  END,
  join_date || 'T00:00:00Z'
FROM athletes;

CREATE UNIQUE INDEX subscriptions_v4_one_active_per_athlete
  ON subscriptions_v4 (athlete_id)
  WHERE status = 'active';

CREATE TABLE payments_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  plan_code TEXT NOT NULL,
  paid_at TEXT NOT NULL CHECK (paid_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  payment_type_code TEXT NOT NULL,
  FOREIGN KEY (athlete_id) REFERENCES athletes_v4 (id) ON DELETE RESTRICT,
  FOREIGN KEY (plan_code) REFERENCES membership_plans_v4 (code) ON DELETE RESTRICT,
  FOREIGN KEY (payment_type_code) REFERENCES payment_types (code) ON DELETE RESTRICT
);

INSERT INTO payments_v4 (id, athlete_id, amount_cents, plan_code, paid_at, payment_type_code)
SELECT
  id,
  athlete_id,
  amount * 100,
  plan,
  CASE
    WHEN instr(paid_at, 'T') > 0 THEN paid_at
    ELSE paid_at || 'T00:00:00Z'
  END,
  type
FROM payments;

CREATE TABLE visits_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  workout_id INTEGER,
  visited_at TEXT NOT NULL CHECK (visited_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  FOREIGN KEY (athlete_id) REFERENCES athletes_v4 (id) ON DELETE RESTRICT,
  FOREIGN KEY (workout_id) REFERENCES workouts_v4 (id) ON DELETE RESTRICT
);

INSERT INTO visits_v4 (id, athlete_id, workout_id, visited_at)
SELECT
  id,
  athlete_id,
  NULL,
  visited_at
FROM visits;

DROP TABLE bookings;
DROP TABLE payments;
DROP TABLE visits;
DROP TABLE workouts;
DROP TABLE coaches;
DROP TABLE athletes;
DROP TABLE membership_plans;
DROP TABLE athlete_statuses;
DROP TABLE workout_intensities;
DROP TABLE reminder_offsets;

ALTER TABLE membership_plans_v4 RENAME TO membership_plans;
ALTER TABLE athlete_statuses_v4 RENAME TO athlete_statuses;
ALTER TABLE workout_intensities_v4 RENAME TO workout_intensities;
ALTER TABLE reminder_offsets_v4 RENAME TO reminder_offsets;
ALTER TABLE athletes_v4 RENAME TO athletes;
ALTER TABLE coaches_v4 RENAME TO coaches;
ALTER TABLE coach_schedule_v4 RENAME TO coach_schedule;
ALTER TABLE workouts_v4 RENAME TO workouts;
ALTER TABLE bookings_v4 RENAME TO bookings;
ALTER TABLE subscriptions_v4 RENAME TO subscriptions;
ALTER TABLE payments_v4 RENAME TO payments;
ALTER TABLE visits_v4 RENAME TO visits;
