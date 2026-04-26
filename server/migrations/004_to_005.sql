CREATE UNIQUE INDEX IF NOT EXISTS membership_plans_display_name_unique
  ON membership_plans (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS payment_types_display_name_unique
  ON payment_types (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS payment_types_one_default_new
  ON payment_types (is_default_new)
  WHERE is_default_new = 1;

CREATE UNIQUE INDEX IF NOT EXISTS payment_types_one_default_renewal
  ON payment_types (is_default_renewal)
  WHERE is_default_renewal = 1;

CREATE UNIQUE INDEX IF NOT EXISTS athlete_statuses_display_name_unique
  ON athlete_statuses (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS workout_types_display_name_unique
  ON workout_types (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS workout_intensities_display_name_unique
  ON workout_intensities (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS booking_statuses_display_name_unique
  ON booking_statuses (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS booking_statuses_one_default_new
  ON booking_statuses (is_default_new)
  WHERE is_default_new = 1;

CREATE UNIQUE INDEX IF NOT EXISTS reminder_methods_display_name_unique
  ON reminder_methods (display_name);

CREATE UNIQUE INDEX IF NOT EXISTS reminder_offsets_display_name_unique
  ON reminder_offsets (display_name);

CREATE TABLE IF NOT EXISTS subscription_statuses (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1)),
  is_history INTEGER NOT NULL DEFAULT 0 CHECK (is_history IN (0, 1)),
  is_default_new INTEGER NOT NULL DEFAULT 0 CHECK (is_default_new IN (0, 1))
);

INSERT OR IGNORE INTO subscription_statuses (code, display_name, sort_order, is_active, is_current, is_history, is_default_new) VALUES
  ('active', 'АКТИВНИЙ', 1, 1, 1, 0, 1),
  ('expired', 'ЗАВЕРШЕНИЙ', 2, 1, 0, 1, 0),
  ('cancelled', 'СКАСОВАНИЙ', 3, 1, 0, 1, 0);

CREATE UNIQUE INDEX IF NOT EXISTS subscription_statuses_one_default_new
  ON subscription_statuses (is_default_new)
  WHERE is_default_new = 1;

CREATE TABLE IF NOT EXISTS subscriptions_v5 (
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

INSERT OR IGNORE INTO subscriptions_v5 (id, athlete_id, plan_code, start_date, end_date, status_code, created_at)
SELECT
  id,
  athlete_id,
  plan_code,
  start_date,
  end_date,
  status,
  created_at
FROM subscriptions;

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_v5_one_active_per_athlete
  ON subscriptions_v5 (athlete_id)
  WHERE status_code = 'active';

CREATE TABLE IF NOT EXISTS payments_v5 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  paid_at TEXT NOT NULL CHECK (paid_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z'),
  payment_type_code TEXT NOT NULL,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions_v5 (id) ON DELETE RESTRICT,
  FOREIGN KEY (payment_type_code) REFERENCES payment_types (code) ON DELETE RESTRICT
);

INSERT OR IGNORE INTO payments_v5 (id, subscription_id, amount_cents, paid_at, payment_type_code)
SELECT
  p.id,
  COALESCE(
    (
      SELECT s.id
      FROM subscriptions_v5 s
      WHERE s.athlete_id = p.athlete_id
        AND s.plan_code = p.plan_code
        AND substr(p.paid_at, 1, 10) BETWEEN s.start_date AND s.end_date
      ORDER BY s.end_date DESC, s.id DESC
      LIMIT 1
    ),
    (
      SELECT s.id
      FROM subscriptions_v5 s
      WHERE s.athlete_id = p.athlete_id
        AND s.plan_code = p.plan_code
      ORDER BY
        s.end_date DESC,
        s.id DESC
      LIMIT 1
    )
  ) AS subscription_id,
  p.amount_cents,
  p.paid_at,
  p.payment_type_code
FROM payments p;

DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS subscriptions;

ALTER TABLE subscriptions_v5 RENAME TO subscriptions;
ALTER TABLE payments_v5 RENAME TO payments;
