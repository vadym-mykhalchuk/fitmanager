import type {
  AthleteStatusItem,
  BookingStatusItem,
  MembershipPlanItem,
  PaymentTypeItem,
  ReferenceDataResponse,
  ReferenceItem,
  ReminderOffsetItem,
  SubscriptionStatusItem,
} from '../../shared/types.js';
import { db } from '../db.js';
import type { ReferenceTable, SqlRow } from '../lib/types.js';
import {
  mapAthleteStatus,
  mapBookingStatus,
  mapMembershipPlan,
  mapPaymentType,
  mapReferenceItem,
  mapReminderOffset,
  mapSubscriptionStatus,
} from './common.js';

export const referenceExists = (table: ReferenceTable, code: string): boolean => {
  const row = db
    .prepare(`SELECT 1 AS ok FROM ${table} WHERE code = ? AND is_active = 1`)
    .get(code) as { ok?: number } | undefined;

  return Boolean(row?.ok);
};

export const getMembershipPlanPrice = (code: string): number | null => {
  const row = db
    .prepare(`
      SELECT monthly_price_cents AS monthlyPriceCents
      FROM membership_plans
      WHERE code = ? AND is_active = 1
    `)
    .get(code) as { monthlyPriceCents?: number } | undefined;

  return row?.monthlyPriceCents ?? null;
};

export const getAccessibleAthleteStatusCode = (): string | null => {
  const row = db
    .prepare(`
      SELECT code
      FROM athlete_statuses
      WHERE is_active = 1 AND allows_access = 1
      ORDER BY sort_order, code
      LIMIT 1
    `)
    .get() as { code?: string } | undefined;

  return row?.code ?? null;
};

export const getDefaultBookingStatusCode = (): string | null => {
  const row = db
    .prepare(`
      SELECT code
      FROM booking_statuses
      WHERE is_active = 1 AND is_default_new = 1
      ORDER BY sort_order, code
      LIMIT 1
    `)
    .get() as { code?: string } | undefined;

  return row?.code ?? null;
};

export const getCancelledBookingStatusCode = (): string | null => {
  const row = db
    .prepare(`
      SELECT code
      FROM booking_statuses
      WHERE is_active = 1 AND is_history = 1 AND can_reactivate = 1
      ORDER BY sort_order, code
      LIMIT 1
    `)
    .get() as { code?: string } | undefined;

  return row?.code ?? null;
};

export const getRenewalPaymentTypeCode = (): string | null => {
  const row = db
    .prepare(`
      SELECT code
      FROM payment_types
      WHERE is_active = 1 AND is_default_renewal = 1
      ORDER BY sort_order, code
      LIMIT 1
    `)
    .get() as { code?: string } | undefined;

  return row?.code ?? null;
};

export const getDefaultSubscriptionStatusCode = (): string | null => {
  const row = db
    .prepare(`
      SELECT code
      FROM subscription_statuses
      WHERE is_active = 1 AND is_default_new = 1
      ORDER BY sort_order, code
      LIMIT 1
    `)
    .get() as { code?: string } | undefined;

  return row?.code ?? null;
};

export const listMembershipPlans = (): MembershipPlanItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        monthly_price_cents AS monthlyPriceCents,
        sort_order AS sortOrder,
        is_active AS isActive
      FROM membership_plans
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapMembershipPlan);

export const listPaymentTypes = (): PaymentTypeItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive,
        is_default_new AS isDefaultNew,
        is_default_renewal AS isDefaultRenewal
      FROM payment_types
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapPaymentType);

export const listAthleteStatuses = (): AthleteStatusItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive,
        allows_access AS allowsAccess
      FROM athlete_statuses
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapAthleteStatus);

export const listWorkoutTypes = (): ReferenceItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive
      FROM workout_types
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapReferenceItem);

export const listWorkoutIntensities = (): ReferenceItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive
      FROM workout_intensities
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapReferenceItem);

export const listBookingStatuses = (): BookingStatusItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive,
        is_current AS isCurrent,
        is_history AS isHistory,
        is_default_new AS isDefaultNew,
        can_reactivate AS canReactivate
      FROM booking_statuses
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapBookingStatus);

export const listSubscriptionStatuses = (): SubscriptionStatusItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive,
        is_current AS isCurrent,
        is_history AS isHistory,
        is_default_new AS isDefaultNew
      FROM subscription_statuses
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapSubscriptionStatus);

export const listReminderMethods = (): ReferenceItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        sort_order AS sortOrder,
        is_active AS isActive
      FROM reminder_methods
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapReferenceItem);

export const listReminderOffsets = (): ReminderOffsetItem[] =>
  (db
    .prepare(`
      SELECT
        code,
        display_name AS displayName,
        minutes_before AS minutesBefore,
        sort_order AS sortOrder,
        is_active AS isActive
      FROM reminder_offsets
      ORDER BY sort_order, code
    `)
    .all() as SqlRow[]).map(mapReminderOffset);

export const getReferenceData = (): ReferenceDataResponse => ({
  membershipPlans: listMembershipPlans(),
  paymentTypes: listPaymentTypes(),
  athleteStatuses: listAthleteStatuses(),
  workoutTypes: listWorkoutTypes(),
  workoutIntensities: listWorkoutIntensities(),
  bookingStatuses: listBookingStatuses(),
  subscriptionStatuses: listSubscriptionStatuses(),
  reminderMethods: listReminderMethods(),
  reminderOffsets: listReminderOffsets(),
});
