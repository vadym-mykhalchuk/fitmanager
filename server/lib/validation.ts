import { SIMPLE_EMAIL_PATTERN } from '../../shared/constants.js';
import type { CoachScheduleSlotPayload } from '../../shared/types.js';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

export const parseId = (value: string): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

export const normalizeRequiredText = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export const normalizeOptionalText = (value: unknown): string | null => {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export const isoDate = (date: Date): string => date.toISOString().slice(0, 10);
export const isoTimestamp = (date: Date): string => date.toISOString().slice(0, 19) + 'Z';
export const isIsoDate = (value: string): boolean => ISO_DATE_PATTERN.test(value);
export const isUtcTimestamp = (value: string): boolean => ISO_TIMESTAMP_PATTERN.test(value);
export const isTimeValue = (value: string): boolean => TIME_PATTERN.test(value);
export const isEmailValue = (value: string): boolean => SIMPLE_EMAIL_PATTERN.test(value);

export const addMonths = (input: string, months: number): string => {
  const date = new Date(`${input}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return isoDate(date);
};

export const dateWithOffset = (date: string, days: number): string => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return isoDate(value);
};

export const getTimestampDate = (value: string): string => value.slice(0, 10);

export const ensureIsoDate = (value: unknown): string | null => {
  const normalized = normalizeRequiredText(value);
  return normalized && isIsoDate(normalized) ? normalized : null;
};

export const ensureUtcTimestamp = (value: unknown): string | null => {
  const normalized = normalizeRequiredText(value);
  return normalized && isUtcTimestamp(normalized) ? normalized : null;
};

export const validateScheduleSlotPayload = (
  slot: CoachScheduleSlotPayload,
): CoachScheduleSlotPayload | null => {
  if (!Number.isInteger(slot.dayOfWeek) || slot.dayOfWeek < 1 || slot.dayOfWeek > 7) {
    return null;
  }

  if (
    !isTimeValue(slot.startTime) ||
    !isTimeValue(slot.endTime) ||
    slot.startTime >= slot.endTime
  ) {
    return null;
  }

  return {
    dayOfWeek: slot.dayOfWeek,
    startTime: slot.startTime,
    endTime: slot.endTime,
  };
};

export const normalizeScheduleSlots = (value: unknown): CoachScheduleSlotPayload[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalized = value
    .map((slot) => {
      if (!slot || typeof slot !== 'object') {
        return null;
      }

      return validateScheduleSlotPayload({
        dayOfWeek: Number((slot as Record<string, unknown>).dayOfWeek),
        startTime: String((slot as Record<string, unknown>).startTime ?? ''),
        endTime: String((slot as Record<string, unknown>).endTime ?? ''),
      });
    })
    .filter((slot): slot is CoachScheduleSlotPayload => slot !== null);

  if (normalized.length !== value.length) {
    return null;
  }

  const uniqueKeys = new Set(
    normalized.map((slot) => `${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}`),
  );
  if (uniqueKeys.size !== normalized.length) {
    return null;
  }

  return normalized.sort((left, right) => {
    if (left.dayOfWeek !== right.dayOfWeek) {
      return left.dayOfWeek - right.dayOfWeek;
    }
    return left.startTime.localeCompare(right.startTime);
  });
};
