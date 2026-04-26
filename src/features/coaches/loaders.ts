import { api } from '../../api';
import type { Coach, WorkoutSummary } from '../../../shared/types';

export type CoachesRouteContext = {
  coaches: Coach[];
  refreshCoaches: () => Promise<Coach[] | null>;
};

export type CoachDetailLoaderData = WorkoutSummary[];

export const coachesLoader = async (): Promise<Coach[]> => api.getCoaches();
export const coachDetailLoader = async (): Promise<CoachDetailLoaderData> => api.getWorkouts();

export type CoachesLoaderData = Awaited<ReturnType<typeof coachesLoader>>;
