import { db } from '../db.js';
import { ACTIVE_SUBSCRIPTION_STATUS_CODE, EXPIRED_SUBSCRIPTION_STATUS_CODE } from '../lib/constants.js';
import { isoDate } from '../lib/validation.js';

export const syncSubscriptionStatuses = (): void => {
  const today = isoDate(new Date());
  db.prepare(`
    UPDATE subscriptions
    SET status_code = '${EXPIRED_SUBSCRIPTION_STATUS_CODE}'
    WHERE status_code = '${ACTIVE_SUBSCRIPTION_STATUS_CODE}'
      AND end_date < ?
  `).run(today);
};
