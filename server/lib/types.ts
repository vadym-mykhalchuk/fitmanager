export type SqlValue = string | number | null;
export type SqlRow = Record<string, SqlValue>;

export type ReferenceTable =
  | 'membership_plans'
  | 'payment_types'
  | 'athlete_statuses'
  | 'workout_types'
  | 'workout_intensities'
  | 'booking_statuses'
  | 'subscription_statuses'
  | 'reminder_methods'
  | 'reminder_offsets';
