PRAGMA foreign_keys = ON;

INSERT INTO membership_plans (code, display_name, monthly_price_cents, sort_order, is_active) VALUES
  ('BASIC', 'BASIC', 80000, 1, 1),
  ('PRO', 'PRO', 120000, 2, 1),
  ('VIP', 'VIP', 200000, 3, 1);

INSERT INTO payment_types (code, display_name, sort_order, is_active, is_default_new, is_default_renewal) VALUES
  ('new_membership', 'Новий', 1, 1, 1, 0),
  ('renewal', 'Продовження', 2, 1, 0, 1);

INSERT INTO athlete_statuses (code, display_name, sort_order, is_active, allows_access) VALUES
  ('active', 'Активний', 1, 1, 1),
  ('inactive', 'Неактивний', 2, 1, 0);

INSERT INTO workout_types (code, display_name, sort_order, is_active) VALUES
  ('strength', 'СИЛОВЕ', 1, 1),
  ('cardio', 'КАРДІО', 2, 1);

INSERT INTO workout_intensities (code, display_name, sort_order, is_active) VALUES
  ('high', 'ВИСОКА', 1, 1),
  ('medium', 'СЕРЕДНЯ', 2, 1),
  ('low', 'НИЗЬКА', 3, 1);

INSERT INTO booking_statuses (code, display_name, sort_order, is_active, is_current, is_history, is_default_new, can_reactivate) VALUES
  ('booked', 'ЗАПИСАНО', 1, 1, 1, 0, 1, 0),
  ('completed', 'ЗАВЕРШЕНО', 2, 1, 0, 1, 0, 0),
  ('cancelled', 'СКАСОВАНО', 3, 1, 0, 1, 0, 1);

INSERT INTO subscription_statuses (code, display_name, sort_order, is_active, is_current, is_history, is_default_new) VALUES
  ('active', 'АКТИВНИЙ', 1, 1, 1, 0, 1),
  ('expired', 'ЗАВЕРШЕНИЙ', 2, 1, 0, 1, 0),
  ('cancelled', 'СКАСОВАНИЙ', 3, 1, 0, 1, 0);

INSERT INTO reminder_methods (code, display_name, sort_order, is_active) VALUES
  ('push', 'Push', 1, 1),
  ('email', 'Email', 2, 1);

INSERT INTO reminder_offsets (code, display_name, minutes_before, sort_order, is_active) VALUES
  ('15m', 'За 15 хв', 15, 1, 1),
  ('1h', 'За 1 год', 60, 2, 1),
  ('2h', 'За 2 год', 120, 3, 1),
  ('1d', 'За 1 день', 1440, 4, 1);

INSERT INTO athletes (id, name, status_code, join_date) VALUES
  (1, 'Олександр Коваленко', 'active', '2023-01-15'),
  (2, 'Марія Ткаченко', 'active', '2023-03-22'),
  (3, 'Іван Петренко', 'inactive', '2022-11-05'),
  (4, 'Анна Шевченко', 'active', '2024-01-10'),
  (5, 'Дмитро Бойко', 'active', '2023-08-17');

INSERT INTO coaches (id, name, specialty, rating) VALUES
  (1, 'Максим В.', 'КРОСФІТ / ВАЖКА АТЛЕТИКА', 4.9),
  (2, 'Олена К.', 'ФУНКЦІОНАЛ / СТРЕТЧИНГ', 4.8),
  (3, 'Андрій М.', 'САЙКЛІНГ / КАРДІО', 4.7);

INSERT INTO coach_schedule (coach_id, day_of_week, start_time, end_time) VALUES
  (1, 1, '09:00', '15:00'),
  (1, 3, '09:00', '15:00'),
  (1, 5, '09:00', '15:00'),
  (2, 2, '10:00', '18:00'),
  (2, 4, '10:00', '18:00'),
  (2, 6, '10:00', '18:00'),
  (3, 1, '16:00', '21:00'),
  (3, 2, '16:00', '21:00'),
  (3, 3, '16:00', '21:00'),
  (3, 4, '16:00', '21:00'),
  (3, 5, '16:00', '21:00');

INSERT INTO workouts (id, class_name, coach_id, starts_at, ends_at, capacity, type_code, intensity_code) VALUES
  (1, 'ХАРДКОР КРОСФІТ', 1, '2026-04-05T09:00:00Z', '2026-04-05T10:00:00Z', 20, 'strength', 'high'),
  (2, 'СИЛОВА БАЗА', 3, '2026-04-05T10:30:00Z', '2026-04-05T11:30:00Z', 15, 'strength', 'high'),
  (3, 'ФУНКЦІОНАЛКА', 2, '2026-04-05T12:00:00Z', '2026-04-05T13:00:00Z', 20, 'cardio', 'medium'),
  (4, 'САЙКЛІНГ СПРИНТ', 3, '2026-04-05T17:00:00Z', '2026-04-05T18:00:00Z', 25, 'cardio', 'high'),
  (5, 'TRX ВИТРИВАЛІСТЬ', 1, '2026-04-06T18:30:00Z', '2026-04-06T19:30:00Z', 12, 'strength', 'medium'),
  (6, 'ЙОГА ВІДНОВЛЕННЯ', 2, '2026-04-02T18:00:00Z', '2026-04-02T19:00:00Z', 16, 'cardio', 'low'),
  (7, 'СИЛОВИЙ ТЕМП', 1, '2026-04-03T08:00:00Z', '2026-04-03T09:00:00Z', 14, 'strength', 'medium'),
  (8, 'КАРДІО ПОТІК', 3, '2026-04-04T19:00:00Z', '2026-04-04T20:00:00Z', 18, 'cardio', 'medium');

INSERT INTO subscriptions (id, athlete_id, plan_code, start_date, end_date, status_code, created_at) VALUES
  (1, 1, 'BASIC', '2023-01-15', '2023-12-31', 'expired', '2023-01-15T09:00:00Z'),
  (2, 1, 'PRO', '2024-01-01', '2025-12-31', 'expired', '2024-01-01T09:00:00Z'),
  (3, 1, 'VIP', '2026-03-10', '2026-05-10', 'active', '2026-03-10T08:30:00Z'),
  (4, 2, 'BASIC', '2023-03-22', '2024-03-21', 'expired', '2023-03-22T10:00:00Z'),
  (5, 2, 'PRO', '2026-03-18', '2026-04-18', 'active', '2026-03-18T10:00:00Z'),
  (6, 3, 'BASIC', '2026-03-01', '2026-04-01', 'expired', '2026-03-01T09:15:00Z'),
  (7, 4, 'PRO', '2026-03-11', '2026-04-11', 'active', '2026-03-11T09:45:00Z'),
  (8, 5, 'BASIC', '2026-03-17', '2026-08-17', 'active', '2026-03-17T11:00:00Z');

INSERT INTO bookings (athlete_id, workout_id, status_code, booked_at, reminder_method_code, reminder_offset_code) VALUES
  (1, 1, 'booked', '2026-04-04T08:00:00Z', 'push', '1h'),
  (2, 1, 'booked', '2026-04-04T08:05:00Z', 'email', '1d'),
  (4, 1, 'booked', '2026-04-04T08:10:00Z', NULL, NULL),
  (1, 2, 'booked', '2026-04-04T09:00:00Z', NULL, NULL),
  (5, 2, 'booked', '2026-04-04T09:05:00Z', 'push', '2h'),
  (2, 3, 'booked', '2026-04-04T10:00:00Z', NULL, NULL),
  (3, 3, 'booked', '2026-04-04T10:05:00Z', NULL, NULL),
  (4, 3, 'booked', '2026-04-04T10:10:00Z', 'email', '1h'),
  (1, 4, 'booked', '2026-04-04T11:00:00Z', NULL, NULL),
  (2, 4, 'booked', '2026-04-04T11:05:00Z', NULL, NULL),
  (3, 4, 'booked', '2026-04-04T11:10:00Z', NULL, NULL),
  (4, 4, 'booked', '2026-04-04T11:15:00Z', NULL, NULL),
  (5, 4, 'booked', '2026-04-04T11:20:00Z', NULL, NULL),
  (3, 5, 'booked', '2026-04-05T08:00:00Z', NULL, NULL),
  (5, 5, 'booked', '2026-04-05T08:10:00Z', 'push', '1h'),
  (1, 7, 'completed', '2026-04-02T07:40:00Z', NULL, NULL),
  (2, 8, 'completed', '2026-04-03T18:20:00Z', NULL, NULL),
  (4, 6, 'completed', '2026-04-01T17:30:00Z', NULL, NULL),
  (5, 8, 'completed', '2026-04-03T18:35:00Z', NULL, NULL),
  (3, 6, 'completed', '2026-04-01T17:45:00Z', NULL, NULL);

INSERT INTO payments (subscription_id, amount_cents, paid_at, payment_type_code) VALUES
  (3, 200000, '2026-04-01T09:00:00Z', 'renewal'),
  (5, 120000, '2026-04-02T10:00:00Z', 'renewal'),
  (7, 120000, '2026-04-03T11:00:00Z', 'new_membership'),
  (8, 80000, '2026-03-15T12:00:00Z', 'renewal'),
  (6, 80000, '2026-03-28T09:30:00Z', 'renewal');

INSERT INTO visits (athlete_id, workout_id, visited_at) VALUES
  (1, NULL, '2026-03-30T08:30:00Z'),
  (2, NULL, '2026-03-30T18:45:00Z'),
  (4, NULL, '2026-03-30T09:15:00Z'),
  (5, NULL, '2026-03-30T12:00:00Z'),
  (1, NULL, '2026-03-31T08:20:00Z'),
  (2, NULL, '2026-03-31T19:00:00Z'),
  (3, NULL, '2026-03-31T10:00:00Z'),
  (4, NULL, '2026-03-31T10:15:00Z'),
  (1, NULL, '2026-04-01T09:00:00Z'),
  (2, NULL, '2026-04-01T18:30:00Z'),
  (3, NULL, '2026-04-01T11:30:00Z'),
  (4, NULL, '2026-04-01T08:45:00Z'),
  (5, NULL, '2026-04-01T12:10:00Z'),
  (4, 6, '2026-04-02T17:55:00Z'),
  (3, 6, '2026-04-02T17:58:00Z'),
  (1, 7, '2026-04-03T07:55:00Z'),
  (2, 8, '2026-04-04T18:50:00Z'),
  (5, 8, '2026-04-04T18:55:00Z'),
  (1, 1, '2026-04-05T08:30:00Z'),
  (2, 4, '2026-04-05T16:45:00Z'),
  (4, 1, '2026-04-05T08:45:00Z'),
  (5, NULL, '2026-04-05T12:00:00Z');

INSERT INTO settings (key, value) VALUES
  ('expirationThreshold', '7'),
  ('clubName', 'FitManager HQ'),
  ('contactEmail', 'hq@fit.ua'),
  ('address', 'вул. Спортивна, 1, Київ'),
  ('currentPlan', 'ENTERPRISE');
