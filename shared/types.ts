import type { NOTIFICATION_TYPES } from './constants.js';

export type MembershipPlan = string;
export type AthleteStatus = string;
export type WorkoutType = string;
export type WorkoutIntensity = string;
export type BookingStatus = string;
export type SubscriptionStatusCode = 'active' | 'expired' | 'cancelled';
export type ReminderMethod = string;
export type ReminderOffset = string;
export type PaymentTypeCode = string;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export type VisitKind = 'general' | 'workout';

export interface ReferenceItem {
  code: string;
  displayName: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MembershipPlanItem extends ReferenceItem {
  monthlyPriceCents: number;
}

export interface PaymentTypeItem extends ReferenceItem {
  isDefaultNew: boolean;
  isDefaultRenewal: boolean;
}

export interface AthleteStatusItem extends ReferenceItem {
  allowsAccess: boolean;
}

export interface BookingStatusItem extends ReferenceItem {
  isCurrent: boolean;
  isHistory: boolean;
  isDefaultNew: boolean;
  canReactivate: boolean;
}

export interface SubscriptionStatusItem extends ReferenceItem {
  isCurrent: boolean;
  isHistory: boolean;
  isDefaultNew: boolean;
}

export interface ReminderOffsetItem extends ReferenceItem {
  minutesBefore: number;
}

export interface ReferenceDataResponse {
  membershipPlans: MembershipPlanItem[];
  paymentTypes: PaymentTypeItem[];
  athleteStatuses: AthleteStatusItem[];
  workoutTypes: ReferenceItem[];
  workoutIntensities: ReferenceItem[];
  bookingStatuses: BookingStatusItem[];
  subscriptionStatuses: SubscriptionStatusItem[];
  reminderMethods: ReferenceItem[];
  reminderOffsets: ReminderOffsetItem[];
}

export interface ActivityPoint {
  name: string;
  date: string;
  visits: number;
  workouts: number;
}

export interface DashboardStats {
  activeAthletes: number;
  monthlyRevenueCents: number;
  visitsToday: number;
  workoutsToday: number;
}

export interface DashboardData {
  referenceDate: string;
  stats: DashboardStats;
  activityData: ActivityPoint[];
  recentCheckins: AthleteSummary[];
  upcomingWorkouts: WorkoutSummary[];
}

export interface AthleteSummary {
  id: string;
  name: string;
  statusCode: AthleteStatus;
  joinDate: string;
  currentPlanCode: MembershipPlan | null;
  currentSubscriptionEndDate: string | null;
  lastVisit: string | null;
}

export interface ActiveBooking {
  id: string;
  workoutId: string;
  workoutName: string;
  startsAt: string;
  endsAt: string;
  trainer: string;
  statusCode: BookingStatus;
  reminderMethodCode: ReminderMethod | null;
  reminderOffsetCode: ReminderOffset | null;
}

export interface BookingHistoryItem {
  id: string;
  workoutId: string;
  workoutName: string;
  startsAt: string;
  endsAt: string;
  trainer: string;
  statusCode: BookingStatus;
}

export interface PaymentRecord {
  id: string;
  subscriptionId: string;
  athleteId: string;
  athleteName: string;
  amountCents: number;
  planCode: MembershipPlan;
  paidAt: string;
  paymentTypeCode: PaymentTypeCode;
  paymentTypeLabel: string;
}

export interface SubscriptionRecord {
  id: string;
  planCode: MembershipPlan;
  startDate: string;
  endDate: string;
  statusCode: SubscriptionStatusCode;
  createdAt: string;
}

export interface VisitHistoryItem {
  id: string;
  visitedAt: string;
  workoutId: string | null;
  workoutName: string | null;
  kind: VisitKind;
}

export interface AthleteDetails extends AthleteSummary {
  activeBookings: ActiveBooking[];
  bookingHistory: BookingHistoryItem[];
  visitHistory: VisitHistoryItem[];
  payments: PaymentRecord[];
  subscriptionHistory: SubscriptionRecord[];
}

export interface WorkoutSummary {
  id: string;
  className: string;
  coachId: string;
  trainer: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  enrolledAthletes: string[];
  typeCode: WorkoutType;
  intensityCode: WorkoutIntensity;
}

export interface CoachScheduleSlot {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Coach {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  uniqueClientsCount: number;
  scheduleSlots: CoachScheduleSlot[];
}

export interface SettingsData {
  expirationThreshold: number;
  clubName: string;
  contactEmail: string;
  address: string;
  currentPlan: string;
}

export interface NotificationItem {
  id: string;
  message: string;
  date: string;
  read: boolean;
  type: NotificationType;
}

export interface AthletePayload {
  name: string;
  planCode: MembershipPlan;
  statusCode?: AthleteStatus;
}

export interface WorkoutPayload {
  className: string;
  coachId: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  typeCode: WorkoutType;
  intensityCode: WorkoutIntensity;
}

export interface CoachScheduleSlotPayload {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface CoachPayload {
  name: string;
  specialty: string;
  scheduleSlots: CoachScheduleSlotPayload[];
}

export interface RenewPayload {
  planCode: MembershipPlan;
  months: number;
}

export interface SettingsPayload {
  expirationThreshold?: number;
  clubName?: string;
  contactEmail?: string;
  address?: string;
  currentPlan?: string;
}
