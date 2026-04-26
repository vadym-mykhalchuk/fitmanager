import type { PaymentRecord } from '../../shared/types.js';
import { db } from '../db.js';
import type { SqlRow } from '../lib/types.js';
import { mapPayment } from './common.js';

export const listPayments = (): PaymentRecord[] =>
  (db
    .prepare(`
      SELECT
        p.id,
        p.subscription_id AS subscriptionId,
        s.athlete_id AS athleteId,
        a.name AS athleteName,
        p.amount_cents AS amountCents,
        s.plan_code AS planCode,
        p.paid_at AS paidAt,
        p.payment_type_code AS paymentTypeCode,
        pt.display_name AS paymentTypeLabel
      FROM payments p
      JOIN subscriptions s ON s.id = p.subscription_id
      JOIN athletes a ON a.id = s.athlete_id
      JOIN payment_types pt ON pt.code = p.payment_type_code
      ORDER BY p.paid_at DESC, p.id DESC
    `)
    .all() as SqlRow[]).map(mapPayment);
