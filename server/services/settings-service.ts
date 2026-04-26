import type { SettingsPayload } from '../../shared/types.js';
import { runInTransaction } from '../db.js';
import { RequestError } from '../lib/errors.js';
import { isEmailValue, normalizeRequiredText } from '../lib/validation.js';
import { getSettings, upsertSettingsEntries } from '../repositories/settings-repository.js';

export const updateSettings = (payload: SettingsPayload) => {
  const updates: Array<[string, string]> = [];

  if (
    payload.expirationThreshold !== undefined &&
    (!Number.isInteger(payload.expirationThreshold) || payload.expirationThreshold <= 0)
  ) {
    throw new RequestError(400, 'Некоректний поріг нагадування.');
  }

  if (payload.expirationThreshold !== undefined) {
    updates.push(['expirationThreshold', String(payload.expirationThreshold)]);
  }

  if (payload.clubName !== undefined) {
    const clubName = normalizeRequiredText(payload.clubName);
    if (!clubName) {
      throw new RequestError(400, 'Назва клубу не може бути порожньою.');
    }

    updates.push(['clubName', clubName]);
  }

  if (payload.contactEmail !== undefined) {
    const contactEmail = normalizeRequiredText(payload.contactEmail);
    if (!contactEmail || !isEmailValue(contactEmail)) {
      throw new RequestError(400, 'Некоректний контактний email.');
    }

    updates.push(['contactEmail', contactEmail]);
  }

  if (payload.address !== undefined) {
    const address = normalizeRequiredText(payload.address);
    if (!address) {
      throw new RequestError(400, 'Адреса не може бути порожньою.');
    }

    updates.push(['address', address]);
  }

  if (payload.currentPlan !== undefined) {
    const currentPlan = normalizeRequiredText(payload.currentPlan);
    if (!currentPlan) {
      throw new RequestError(400, 'Системний план не може бути порожнім.');
    }

    updates.push(['currentPlan', currentPlan]);
  }

  if (!updates.length) {
    throw new RequestError(400, 'Немає змін для налаштувань.');
  }

  runInTransaction(() => {
    upsertSettingsEntries(updates);
  });

  return getSettings();
};
