-- 1. Атлети, в яких активний абонемент завершується в заданому діапазоні.
-- Parameters:
--   :from_date = '2026-04-05'
--   :to_date = '2026-04-12'
SELECT
  a.name,
  mp.display_name AS plan_name,
  ast.display_name AS athlete_status_name,
  ss.display_name AS subscription_status_name,
  s.start_date,
  s.end_date
FROM subscriptions s
JOIN athletes a ON a.id = s.athlete_id
JOIN membership_plans mp ON mp.code = s.plan_code
JOIN athlete_statuses ast ON ast.code = a.status_code
JOIN subscription_statuses ss ON ss.code = s.status_code
WHERE ss.is_current = 1
  AND s.end_date BETWEEN :from_date AND :to_date
ORDER BY s.end_date, a.name;

-- 2. Завантаженість тренувань.
SELECT
  w.class_name,
  wt.display_name AS workout_type_name,
  wi.display_name AS intensity_name,
  w.starts_at,
  w.ends_at,
  c.name AS coach_name,
  w.capacity,
  COUNT(CASE WHEN COALESCE(bs.is_current, 0) = 1 THEN 1 END) AS booked_count
FROM workouts w
JOIN coaches c ON c.id = w.coach_id
JOIN workout_types wt ON wt.code = w.type_code
JOIN workout_intensities wi ON wi.code = w.intensity_code
LEFT JOIN bookings b ON b.workout_id = w.id
LEFT JOIN booking_statuses bs ON bs.code = b.status_code
GROUP BY w.id
ORDER BY w.starts_at, w.ends_at;

-- 3. Дохід за місяць.
-- Parameters:
--   :month_start = '2026-04-01T00:00:00Z'
--   :month_end = '2026-04-30T23:59:59Z'
SELECT
  pt.display_name AS payment_type_name,
  SUM(p.amount_cents) AS total_revenue_cents
FROM payments p
JOIN payment_types pt ON pt.code = p.payment_type_code
WHERE p.paid_at BETWEEN :month_start AND :month_end
GROUP BY pt.code, pt.display_name
ORDER BY total_revenue_cents DESC, payment_type_name;

-- 4. Кількість унікальних клієнтів по тренерах за активними бронюваннями.
SELECT
  c.name AS coach_name,
  COUNT(DISTINCT CASE WHEN COALESCE(bs.is_current, 0) = 1 THEN b.athlete_id END) AS unique_clients_count,
  COUNT(CASE WHEN COALESCE(bs.is_current, 0) = 1 THEN 1 END) AS active_bookings_count
FROM coaches c
LEFT JOIN workouts w ON w.coach_id = c.id
LEFT JOIN bookings b ON b.workout_id = w.id
LEFT JOIN booking_statuses bs ON bs.code = b.status_code
GROUP BY c.id
ORDER BY unique_clients_count DESC, c.name;

-- 5. Тижнева активність з поділом на загальні check-in та workout-linked відвідування.
-- Parameters:
--   :date_from = '2026-03-30'
--   :date_to = '2026-04-05'
WITH RECURSIVE period_days(day_date) AS (
  SELECT date(:date_from)
  UNION ALL
  SELECT date(day_date, '+1 day')
  FROM period_days
  WHERE day_date < date(:date_to)
)
SELECT
  day_date,
  (
    SELECT COUNT(*)
    FROM visits v
    WHERE substr(v.visited_at, 1, 10) = day_date
      AND v.workout_id IS NULL
  ) AS general_visits_count,
  (
    SELECT COUNT(*)
    FROM visits v
    WHERE substr(v.visited_at, 1, 10) = day_date
      AND v.workout_id IS NOT NULL
  ) AS workout_visits_count,
  (
    SELECT COUNT(*)
    FROM workouts w
    WHERE substr(w.starts_at, 1, 10) = day_date
  ) AS workouts_count
FROM period_days
ORDER BY day_date;
