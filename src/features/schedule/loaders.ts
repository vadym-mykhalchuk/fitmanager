import { api } from '../../api';
import type { AthleteSummary, Coach, WorkoutSummary } from '../../../shared/types';

export type ScheduleLoaderData = {
  workouts: WorkoutSummary[];
  coaches: Coach[];
};

export type ScheduleRouteContext = {
  workouts: WorkoutSummary[];
  refreshWorkouts: () => Promise<WorkoutSummary[] | null>;
};

export const scheduleLoader = async (): Promise<ScheduleLoaderData> => {
  const [workouts, coaches] = await Promise.all([api.getWorkouts(), api.getCoaches()]);
  return { workouts, coaches };
};

export const workoutDetailLoader = async (): Promise<AthleteSummary[]> => api.getAthletes();

export type ScheduleParentData = Awaited<ReturnType<typeof scheduleLoader>>;
export type WorkoutDetailData = Awaited<ReturnType<typeof workoutDetailLoader>>;
