import { api } from '../../api';
import type { DashboardData } from '../../../shared/types';

export const dashboardLoader = async (): Promise<DashboardData> => api.getDashboard();
