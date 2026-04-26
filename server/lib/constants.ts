export const LOCAL_ORIGIN_PATTERN =
  /^https?:\/\/(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(:\d+)?$/i;

export const weekdayLabels = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export const ACTIVE_SUBSCRIPTION_STATUS_CODE = 'active';
export const EXPIRED_SUBSCRIPTION_STATUS_CODE = 'expired';
export const CANCELLED_SUBSCRIPTION_STATUS_CODE = 'cancelled';

export const businessTables = [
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

export const technicalTables = ['app_meta', 'settings', 'legacy_coach_availability_backup'] as const;
