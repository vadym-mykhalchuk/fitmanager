CREATE TABLE IF NOT EXISTS payment_types (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_default_new INTEGER NOT NULL DEFAULT 0 CHECK (is_default_new IN (0, 1)),
  is_default_renewal INTEGER NOT NULL DEFAULT 0 CHECK (is_default_renewal IN (0, 1))
);

INSERT OR IGNORE INTO payment_types (code, display_name, sort_order, is_active, is_default_new, is_default_renewal) VALUES
  ('new_membership', 'Новий', 1, 1, 1, 0),
  ('renewal', 'Продовження', 2, 1, 0, 1);

ALTER TABLE booking_statuses ADD COLUMN can_reactivate INTEGER NOT NULL DEFAULT 0 CHECK (can_reactivate IN (0, 1));

INSERT OR IGNORE INTO booking_statuses (code, display_name, sort_order, is_active, is_current, is_history, is_default_new, can_reactivate) VALUES
  ('cancelled', 'СКАСОВАНО', 3, 1, 0, 1, 0, 1);

CREATE TABLE payments_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  plan TEXT NOT NULL,
  paid_at TEXT NOT NULL,
  type TEXT NOT NULL,
  FOREIGN KEY (athlete_id) REFERENCES athletes (id) ON DELETE RESTRICT,
  FOREIGN KEY (plan) REFERENCES membership_plans (code) ON DELETE RESTRICT,
  FOREIGN KEY (type) REFERENCES payment_types (code) ON DELETE RESTRICT
);

INSERT INTO payments_new (id, athlete_id, amount, plan, paid_at, type)
SELECT
  id,
  athlete_id,
  amount,
  plan,
  paid_at,
  CASE
    WHEN type = 'Продовження' THEN 'renewal'
    WHEN type = 'Новий' THEN 'new_membership'
    ELSE type
  END
FROM payments;

DROP TABLE payments;
ALTER TABLE payments_new RENAME TO payments;
