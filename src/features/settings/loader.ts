import { api } from '../../api';
import type { AthleteSummary, Coach, PaymentRecord } from '../../../shared/types';

export type SettingsLoaderData = {
  athletes: AthleteSummary[];
  coaches: Coach[];
  payments: PaymentRecord[];
};

export const settingsLoader = async (): Promise<SettingsLoaderData> => {
  const [athletes, coaches, payments] = await Promise.all([api.getAthletes(), api.getCoaches(), api.getPayments()]);
  return { athletes, coaches, payments };
};
