import { api } from '../../api';
import type { PaymentRecord } from '../../../shared/types';

export const financesLoader = async (): Promise<PaymentRecord[]> => api.getPayments();
