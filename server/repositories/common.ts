import type {
  AthleteStatusItem,
  AthleteSummary,
  BookingStatusItem,
  CoachScheduleSlot,
  MembershipPlanItem,
  PaymentRecord,
  PaymentTypeItem,
  ReferenceItem,
  ReminderOffsetItem,
  SubscriptionStatusItem,
  WorkoutSummary,
} from '../../shared/types.js';
import { EXPIRED_SUBSCRIPTION_STATUS_CODE } from '../lib/constants.js';
import type { SqlRow } from '../lib/types.js';

export const mapReferenceItem = (row: SqlRow): ReferenceItem => ({
  code: String(row.code),
  displayName: String(row.displayName),
  sortOrder: Number(row.sortOrder),
  isActive: Boolean(Number(row.isActive)),
});

export const mapMembershipPlan = (row: SqlRow): MembershipPlanItem => ({
  ...mapReferenceItem(row),
  monthlyPriceCents: Number(row.monthlyPriceCents),
});

export const mapPaymentType = (row: SqlRow): PaymentTypeItem => ({
  ...mapReferenceItem(row),
  isDefaultNew: Boolean(Number(row.isDefaultNew)),
  isDefaultRenewal: Boolean(Number(row.isDefaultRenewal)),
});

export const mapAthleteStatus = (row: SqlRow): AthleteStatusItem => ({
  ...mapReferenceItem(row),
  allowsAccess: Boolean(Number(row.allowsAccess)),
});

export const mapBookingStatus = (row: SqlRow): BookingStatusItem => ({
  ...mapReferenceItem(row),
  isCurrent: Boolean(Number(row.isCurrent)),
  isHistory: Boolean(Number(row.isHistory)),
  isDefaultNew: Boolean(Number(row.isDefaultNew)),
  canReactivate: Boolean(Number(row.canReactivate)),
});

export const mapSubscriptionStatus = (row: SqlRow): SubscriptionStatusItem => ({
  ...mapReferenceItem(row),
  isCurrent: Boolean(Number(row.isCurrent)),
  isHistory: Boolean(Number(row.isHistory)),
  isDefaultNew: Boolean(Number(row.isDefaultNew)),
});

export const mapReminderOffset = (row: SqlRow): ReminderOffsetItem => ({
  ...mapReferenceItem(row),
  minutesBefore: Number(row.minutesBefore),
});

export const latestSubscriptionField = (athleteAlias: string, field: string): string => `
  (
    SELECT ${field}
    FROM subscriptions s
    JOIN subscription_statuses ss ON ss.code = s.status_code
    WHERE s.athlete_id = ${athleteAlias}.id
    ORDER BY
      CASE
        WHEN ss.is_current = 1 THEN 0
        WHEN s.status_code = '${EXPIRED_SUBSCRIPTION_STATUS_CODE}' THEN 1
        ELSE 2
      END,
      s.end_date DESC,
      s.id DESC
    LIMIT 1
  )
`;

export const athleteSummarySelect = `
  SELECT
    a.id,
    a.name,
    a.status_code AS statusCode,
    a.join_date AS joinDate,
    ${latestSubscriptionField('a', 's.plan_code')} AS currentPlanCode,
    ${latestSubscriptionField('a', 's.end_date')} AS currentSubscriptionEndDate,
    MAX(v.visited_at) AS lastVisit
  FROM athletes a
  LEFT JOIN visits v ON v.athlete_id = a.id
`;

export const workoutSummarySelect = `
  SELECT
    w.id,
    w.class_name AS className,
    w.coach_id AS coachId,
    c.name AS trainer,
    w.starts_at AS startsAt,
    w.ends_at AS endsAt,
    w.capacity,
    w.type_code AS typeCode,
    w.intensity_code AS intensityCode,
    GROUP_CONCAT(CASE WHEN COALESCE(bs.is_current, 0) = 1 THEN b.athlete_id END) AS enrolledAthletes
  FROM workouts w
  JOIN coaches c ON c.id = w.coach_id
  LEFT JOIN bookings b ON b.workout_id = w.id
  LEFT JOIN booking_statuses bs ON bs.code = b.status_code
`;

export const mapAthleteSummary = (row: SqlRow): AthleteSummary => ({
  id: String(row.id),
  name: String(row.name),
  statusCode: String(row.statusCode),
  joinDate: String(row.joinDate),
  currentPlanCode: row.currentPlanCode ? String(row.currentPlanCode) : null,
  currentSubscriptionEndDate: row.currentSubscriptionEndDate ? String(row.currentSubscriptionEndDate) : null,
  lastVisit: row.lastVisit ? String(row.lastVisit) : null,
});

export const mapWorkoutSummary = (row: SqlRow): WorkoutSummary => ({
  id: String(row.id),
  className: String(row.className),
  coachId: String(row.coachId),
  trainer: String(row.trainer),
  startsAt: String(row.startsAt),
  endsAt: String(row.endsAt),
  capacity: Number(row.capacity),
  typeCode: String(row.typeCode),
  intensityCode: String(row.intensityCode),
  enrolledAthletes: row.enrolledAthletes
    ? String(row.enrolledAthletes)
        .split(',')
        .filter(Boolean)
        .map((value) => String(value))
    : [],
});

export const mapPayment = (row: SqlRow): PaymentRecord => ({
  id: String(row.id),
  subscriptionId: String(row.subscriptionId),
  athleteId: String(row.athleteId),
  athleteName: String(row.athleteName),
  amountCents: Number(row.amountCents),
  planCode: String(row.planCode),
  paidAt: String(row.paidAt),
  paymentTypeCode: String(row.paymentTypeCode),
  paymentTypeLabel: String(row.paymentTypeLabel),
});

export const mapScheduleSlot = (row: SqlRow): CoachScheduleSlot => ({
  id: String(row.id),
  dayOfWeek: Number(row.dayOfWeek),
  startTime: String(row.startTime),
  endTime: String(row.endTime),
});
