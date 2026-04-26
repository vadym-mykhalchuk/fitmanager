import { runInTransaction } from '../db.js';
import { RequestError } from '../lib/errors.js';
import { addMonths, isoDate, isoTimestamp, normalizeRequiredText } from '../lib/validation.js';
import {
  cancelActiveSubscription,
  createAthleteRecord,
  createPaymentRecord,
  createSubscription,
  deleteAthleteRecord,
  ensureAthleteExists,
  getActiveSubscriptionForAthlete,
  getAthleteDependencyCounts,
  getAthleteDetails,
  getLatestSubscriptionId,
  updateAthleteFields,
  updateSubscriptionPlan,
} from '../repositories/athletes-repository.js';
import {
  getAccessibleAthleteStatusCode,
  getDefaultSubscriptionStatusCode,
  getMembershipPlanPrice,
  getRenewalPaymentTypeCode,
  referenceExists,
} from '../repositories/reference-repository.js';
import type { AthletePayload, RenewPayload } from '../../shared/types.js';

export const createAthlete = (payload: AthletePayload) => {
  const normalizedName = normalizeRequiredText(payload.name);
  const planCode = payload.planCode;
  const statusCode = payload.statusCode ?? getAccessibleAthleteStatusCode();
  const defaultSubscriptionStatusCode = getDefaultSubscriptionStatusCode();

  if (
    !normalizedName ||
    !planCode ||
    !statusCode ||
    !defaultSubscriptionStatusCode ||
    !referenceExists('membership_plans', planCode) ||
    !referenceExists('athlete_statuses', statusCode)
  ) {
    throw new RequestError(400, 'Некоректні дані атлета.');
  }

  const athleteId = runInTransaction(() => {
    const today = isoDate(new Date());
    const now = isoTimestamp(new Date());
    const newAthleteId = createAthleteRecord(normalizedName, statusCode, today);
    createSubscription(newAthleteId, planCode, today, addMonths(today, 1), defaultSubscriptionStatusCode, now);
    return newAthleteId;
  });

  const details = getAthleteDetails(athleteId);
  if (!details) {
    throw new RequestError(500, 'Не вдалося зчитати створеного атлета.');
  }

  return details;
};

export const updateAthlete = (athleteId: number, payload: Partial<AthletePayload>) => {
  if (!ensureAthleteExists(athleteId)) {
    throw new RequestError(404, 'Атлета не знайдено.');
  }

  const updates: { name?: string; statusCode?: string } = {};

  if (payload.name !== undefined) {
    const normalizedName = normalizeRequiredText(payload.name);
    if (!normalizedName) {
      throw new RequestError(400, "Ім’я атлета не може бути порожнім.");
    }
    updates.name = normalizedName;
  }

  if (payload.statusCode !== undefined) {
    const statusCode = normalizeRequiredText(payload.statusCode);
    if (!statusCode || !referenceExists('athlete_statuses', statusCode)) {
      throw new RequestError(400, 'Некоректний статус атлета.');
    }
    updates.statusCode = statusCode;
  }

  if (!Object.keys(updates).length && payload.planCode === undefined) {
    throw new RequestError(400, 'Немає змін для збереження.');
  }

  runInTransaction(() => {
    updateAthleteFields(athleteId, updates);

    if (payload.planCode !== undefined) {
      const planCode = normalizeRequiredText(payload.planCode);
      const defaultSubscriptionStatusCode = getDefaultSubscriptionStatusCode();

      if (!planCode || !referenceExists('membership_plans', planCode)) {
        throw new RequestError(400, 'Некоректний тариф.');
      }

      if (!defaultSubscriptionStatusCode) {
        throw new RequestError(500, 'У довіднику відсутній статус підписки за замовчуванням.');
      }

      const latestSubscriptionId = getLatestSubscriptionId(athleteId);

      if (latestSubscriptionId) {
        updateSubscriptionPlan(latestSubscriptionId, planCode);
      } else {
        const today = isoDate(new Date());
        createSubscription(
          athleteId,
          planCode,
          today,
          addMonths(today, 1),
          defaultSubscriptionStatusCode,
          isoTimestamp(new Date()),
        );
      }
    }
  });

  const details = getAthleteDetails(athleteId);
  if (!details) {
    throw new RequestError(500, 'Не вдалося зчитати оновленого атлета.');
  }

  return details;
};

export const deleteAthlete = (athleteId: number): void => {
  if (!ensureAthleteExists(athleteId)) {
    throw new RequestError(404, 'Атлета не знайдено.');
  }

  const dependencyRow = getAthleteDependencyCounts(athleteId);

  if (
    dependencyRow.bookingsCount ||
    dependencyRow.paymentsCount ||
    dependencyRow.visitsCount ||
    dependencyRow.subscriptionsCount
  ) {
    throw new RequestError(409, 'Неможливо видалити атлета: у БД вже є пов’язані записи.');
  }

  deleteAthleteRecord(athleteId);
};

export const renewAthlete = (athleteId: number, payload: RenewPayload) => {
  if (!ensureAthleteExists(athleteId)) {
    throw new RequestError(404, 'Атлета не знайдено.');
  }

  const planCode = payload.planCode;
  const months = Number(payload.months);
  const planPriceCents = planCode ? getMembershipPlanPrice(planCode) : null;
  const renewalPaymentTypeCode = getRenewalPaymentTypeCode();
  const defaultSubscriptionStatusCode = getDefaultSubscriptionStatusCode();

  if (
    !planCode ||
    planPriceCents === null ||
    !renewalPaymentTypeCode ||
    !defaultSubscriptionStatusCode ||
    !Number.isInteger(months) ||
    months <= 0
  ) {
    throw new RequestError(400, 'Некоректні дані для продовження абонемента.');
  }

  runInTransaction(() => {
    const today = isoDate(new Date());
    const now = isoTimestamp(new Date());
    const activeSubscription = getActiveSubscriptionForAthlete(athleteId);
    const baseDate = activeSubscription?.endDate && activeSubscription.endDate > today ? activeSubscription.endDate : today;
    const endDate = addMonths(baseDate, months);

    if (activeSubscription?.id) {
      cancelActiveSubscription(activeSubscription.id);
    }

    const subscriptionId = createSubscription(
      athleteId,
      planCode,
      today,
      endDate,
      defaultSubscriptionStatusCode,
      now,
    );

    createPaymentRecord(subscriptionId, planPriceCents * months, now, renewalPaymentTypeCode);
  });

  const details = getAthleteDetails(athleteId);
  if (!details) {
    throw new RequestError(500, 'Не вдалося зчитати оновленого атлета.');
  }

  return details;
};
