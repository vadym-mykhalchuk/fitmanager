import { DEFAULT_SETTINGS } from '../../shared/constants.js';
import type { SettingsData } from '../../shared/types.js';
import { db } from '../db.js';

export const getSettings = (): SettingsData => {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const map = Object.fromEntries(rows.map((row) => [row.key, row.value]));

  return {
    expirationThreshold: Number(map.expirationThreshold ?? DEFAULT_SETTINGS.expirationThreshold),
    clubName: map.clubName ?? DEFAULT_SETTINGS.clubName,
    contactEmail: map.contactEmail ?? DEFAULT_SETTINGS.contactEmail,
    address: map.address ?? DEFAULT_SETTINGS.address,
    currentPlan: map.currentPlan ?? DEFAULT_SETTINGS.currentPlan,
  };
};

export const upsertSettingsEntries = (entries: Array<[string, string]>): void => {
  const statement = db.prepare(`
    INSERT INTO settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  for (const [key, value] of entries) {
    statement.run(key, value);
  }
};
