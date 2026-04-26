import { api, ApiError } from '../../api';
import type { AthleteDetails, AthleteSummary, WorkoutSummary } from '../../../shared/types';

export type AthletesRouteContext = {
  refreshAthletes: () => Promise<AthleteSummary[] | null>;
};

export type AthleteDetailLoaderResult = {
  athlete: AthleteDetails | null;
  workouts: WorkoutSummary[];
};

export const athletesLoader = async (): Promise<AthleteSummary[]> => api.getAthletes();

export const athleteDetailLoader = async ({
  params,
}: {
  params: { athleteId?: string };
}): Promise<AthleteDetailLoaderResult> => {
  const athleteId = params.athleteId;

  if (!athleteId) {
    throw new Error('Не вказано ID атлета.');
  }

  const workoutsPromise = api.getWorkouts();

  try {
    const [athlete, workouts] = await Promise.all([api.getAthleteDetails(athleteId), workoutsPromise]);
    return { athlete, workouts };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { athlete: null, workouts: await workoutsPromise };
    }

    throw error;
  }
};

export type AthletesLoaderData = Awaited<ReturnType<typeof athletesLoader>>;
export type AthleteDetailLoaderData = Awaited<ReturnType<typeof athleteDetailLoader>>;
