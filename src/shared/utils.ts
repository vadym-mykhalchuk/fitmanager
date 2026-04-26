import { ApiError } from '../api';
import type {
  AthleteStatusItem,
  BookingStatusItem,
  Coach,
  CoachPayload,
  CoachScheduleSlotPayload,
  MembershipPlanItem,
  NotificationItem,
  NotificationType,
  ReferenceDataResponse,
  ReferenceItem,
  WorkoutSummary,
} from '../../shared/types';

export type WorkoutFormState = {
  className: string;
  coachId: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  typeCode: string;
  intensityCode: string;
};

export type CoachEditorState = CoachPayload & {
  rating: number;
};

export const weekdayLabelsShort: Record<number, string> = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
  6: 'Сб',
  7: 'Нд',
};

export const cardClass = 'rounded-xl border border-zinc-800 bg-zinc-900';

export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(' ');

export const getActiveReferenceItems = <T extends ReferenceItem>(items: T[]): T[] =>
  items.filter((item) => item.isActive);

export const getFirstActiveReferenceCode = <T extends ReferenceItem>(items: T[]): string =>
  getActiveReferenceItems(items)[0]?.code ?? '';

export const getReferenceDisplayName = <T extends { code: string; displayName: string }>(
  items: T[],
  code: string | null | undefined,
): string => (!code ? '---' : (items.find((item) => item.code === code)?.displayName ?? code));

export const getMembershipPlanPrice = (
  plans: MembershipPlanItem[],
  code: string | null | undefined,
): number => (!code ? 0 : (plans.find((item) => item.code === code)?.monthlyPriceCents ?? 0));

export const getPlanBadgeClass = (
  plans: MembershipPlanItem[],
  code: string | null | undefined,
): string => {
  const activePlans = getActiveReferenceItems(plans);
  const index = activePlans.findIndex((plan) => plan.code === code);

  if (index === activePlans.length - 1 && index !== -1) {
    return 'bg-lime-400 text-zinc-950';
  }

  if (index === activePlans.length - 2 && index !== -1) {
    return 'bg-zinc-100 text-zinc-900';
  }

  return 'bg-zinc-800 text-zinc-300';
};

export const getAthleteStatusMeta = (
  statuses: AthleteStatusItem[],
  code: string | null | undefined,
) => {
  const status = statuses.find((item) => item.code === code);
  return {
    label: status?.displayName ?? code ?? '---',
    allowsAccess: status?.allowsAccess ?? false,
  };
};

export const getAthleteStatusDotClass = (
  statuses: AthleteStatusItem[],
  code: string | null | undefined,
): string => (getAthleteStatusMeta(statuses, code).allowsAccess ? 'bg-lime-400' : 'bg-red-500');

export const getDefaultAthleteStatusCode = (statuses: AthleteStatusItem[]): string =>
  getActiveReferenceItems(statuses).find((status) => status.allowsAccess)?.code ??
  getFirstActiveReferenceCode(statuses);

export const getToggledAthleteStatusCode = (
  statuses: AthleteStatusItem[],
  currentCode: string,
): string | null => {
  const currentStatus = statuses.find((status) => status.code === currentCode);
  const activeStatuses = getActiveReferenceItems(statuses);

  if (!activeStatuses.length) {
    return null;
  }

  if (!currentStatus) {
    return activeStatuses[0].code;
  }

  return (
    activeStatuses.find((status) => status.allowsAccess !== currentStatus.allowsAccess)?.code ??
    activeStatuses.find((status) => status.code !== currentStatus.code)?.code ??
    currentStatus.code
  );
};

export const getWorkoutTypeBadgeClass = (types: ReferenceItem[], code: string): string =>
  getActiveReferenceItems(types).findIndex((item) => item.code === code) === 0
    ? 'bg-zinc-100 text-zinc-900'
    : 'bg-zinc-800 text-zinc-300';

export const getPrimaryIntensityCode = (intensities: ReferenceItem[]): string | null =>
  getActiveReferenceItems(intensities)[0]?.code ?? null;

export const getDefaultBookingStatusLabel = (statuses: BookingStatusItem[]): string =>
  getActiveReferenceItems(statuses).find((status) => status.isDefaultNew)?.displayName ??
  'Записано';

export const buildNotification = (
  message: string,
  type: NotificationType = 'info',
): NotificationItem => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  message,
  date: new Date().toISOString(),
  read: false,
  type,
});

export const formatCurrency = (cents: number): string =>
  new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    minimumFractionDigits: 2,
  }).format(cents / 100);

export const formatShortDate = (value: string | null): string => {
  if (!value) {
    return '---';
  }

  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
      });
};

export const formatDateTimeUtc = (value: string | null): string => {
  if (!value) {
    return '---';
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      });
};

export const formatTimeUtc = (value: string | null): string => {
  if (!value) {
    return '---';
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      });
};

export const formatWorkoutWindow = (startsAt: string, endsAt: string): string =>
  `${formatShortDate(startsAt.slice(0, 10))} • ${formatTimeUtc(startsAt)} - ${formatTimeUtc(endsAt)}`;

export const getUtcTodayKey = (): string => new Date().toISOString().slice(0, 10);

export const getRelativeVisitLabel = (value: string | null): string => {
  if (!value) {
    return '---';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const todayKey = getUtcTodayKey();
  const yesterday = new Date(`${todayKey}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);

  const visitDay = date.toISOString().slice(0, 10);
  const timePart = formatTimeUtc(value);

  if (visitDay === todayKey) {
    return `Сьогодні, ${timePart}`;
  }

  if (visitDay === yesterday.toISOString().slice(0, 10)) {
    return `Вчора, ${timePart}`;
  }

  return `${formatShortDate(visitDay)} ${timePart}`;
};

export const getInitials = (value: string): string =>
  value
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const getSubscriptionStatus = (subscriptionEndDate: string | null, threshold: number) => {
  if (!subscriptionEndDate) {
    return { label: 'Невідомо', color: 'text-zinc-500', isExpiring: false };
  }

  const today = new Date(`${getUtcTodayKey()}T00:00:00Z`);
  const endDate = new Date(`${subscriptionEndDate}T00:00:00Z`);
  const diffDays = Math.ceil((endDate.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) {
    return { label: 'Прострочено', color: 'text-red-500', isExpiring: true };
  }

  if (diffDays <= threshold) {
    return { label: `Залишилось ${diffDays} дн.`, color: 'text-yellow-500', isExpiring: true };
  }

  return { label: 'Активний', color: 'text-lime-400', isExpiring: false };
};

export const exportToCsv = <T extends object>(rows: T[], filename: string): void => {
  if (!rows.length) {
    return;
  }

  const headers = Object.keys(rows[0] as object);
  const delimiter = ';';
  const escapeCsvCell = (value: string): string =>
    /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const csv = [
    headers.map(escapeCsvCell).join(delimiter),
    ...rows.map((row) =>
      headers
        .map((header) => {
          const rawValue = (row as Record<string, unknown>)[header];

          if (rawValue === null || rawValue === undefined) {
            return '';
          }

          const normalized =
            typeof rawValue === 'object' ? JSON.stringify(rawValue) : String(rawValue);
          return escapeCsvCell(normalized);
        })
        .join(delimiter),
    ),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const getErrorMessage = (error: unknown): string =>
  error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : 'Сталася невідома помилка.';

export const buildUtcTimestamp = (date: string, time: string): string | null =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{2}:\d{2}$/.test(time) ? `${date}T${time}:00Z` : null;

export const formatCoachSchedule = (scheduleSlots: Coach['scheduleSlots']): string =>
  scheduleSlots.length
    ? scheduleSlots
        .map((slot) => `${weekdayLabelsShort[slot.dayOfWeek]} ${slot.startTime}-${slot.endTime}`)
        .join(', ')
    : 'Розклад ще не заповнено';

export const createDefaultCoachScheduleSlot = (): CoachScheduleSlotPayload => ({
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '18:00',
});

export const createEmptyCoachPayload = (): CoachPayload => ({
  name: '',
  specialty: '',
  scheduleSlots: [createDefaultCoachScheduleSlot()],
});

export const cloneCoachScheduleSlots = (
  scheduleSlots: Array<Pick<CoachScheduleSlotPayload, 'dayOfWeek' | 'startTime' | 'endTime'>>,
): CoachScheduleSlotPayload[] =>
  scheduleSlots.map((slot) => ({
    dayOfWeek: slot.dayOfWeek,
    startTime: slot.startTime,
    endTime: slot.endTime,
  }));

export const createCoachEditorState = (coach: Coach | null): CoachEditorState => ({
  name: coach?.name ?? '',
  specialty: coach?.specialty ?? '',
  rating: coach?.rating ?? 5,
  scheduleSlots: cloneCoachScheduleSlots(coach?.scheduleSlots ?? []),
});

export const getWorkoutSearchLabel = (
  workout: WorkoutSummary,
  referenceData: ReferenceDataResponse,
): string =>
  [
    workout.className,
    workout.trainer,
    formatShortDate(workout.startsAt.slice(0, 10)),
    formatTimeUtc(workout.startsAt),
    formatTimeUtc(workout.endsAt),
    getReferenceDisplayName(referenceData.workoutTypes, workout.typeCode),
  ]
    .join(' ')
    .toLowerCase();
