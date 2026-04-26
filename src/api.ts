import type {
  AthleteDetails,
  AthletePayload,
  AthleteSummary,
  Coach,
  CoachPayload,
  DashboardData,
  PaymentRecord,
  ReferenceDataResponse,
  RenewPayload,
  SettingsData,
  SettingsPayload,
  WorkoutPayload,
  WorkoutSummary,
} from '../shared/types';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_PORT = '3001';
const INVALID_JSON = Symbol('invalid-json');
const LOCAL_HOST_PATTERNS = [
  /^localhost$/i,
  /^127(?:\.\d{1,3}){3}$/,
  /^0\.0\.0\.0$/,
  /^10(?:\.\d{1,3}){3}$/,
  /^192\.168(?:\.\d{1,3}){2}$/,
  /^172\.(1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}$/,
];

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

const isLocalHostname = (hostname: string): boolean =>
  LOCAL_HOST_PATTERNS.some((pattern) => pattern.test(hostname));

const buildApiBaseCandidates = (): string[] => {
  const configuredBase = trimTrailingSlash(import.meta.env.VITE_API_BASE_URL ?? '');
  const candidates = configuredBase ? [configuredBase, ''] : [''];

  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;

    if (port !== API_PORT && isLocalHostname(hostname)) {
      candidates.push(`${protocol}//${hostname}:${API_PORT}`);

      if (hostname === '0.0.0.0') {
        candidates.push(`${protocol}//127.0.0.1:${API_PORT}`);
      }
    }
  }

  return Array.from(new Set(candidates));
};

const parseJson = (value: string): unknown | typeof INVALID_JSON => {
  if (!value.trim()) {
    return undefined;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return INVALID_JSON;
  }
};

const looksLikeHtml = (value: string): boolean => /^\s*</.test(value);

const isErrorPayload = (value: unknown): value is { error?: string } =>
  typeof value === 'object' && value !== null && 'error' in value;

const createHeaders = (init?: RequestInit): Headers => {
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');

  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return headers;
};

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const headers = createHeaders(init);
  const candidates = buildApiBaseCandidates();
  let lastApiError: ApiError | null = null;
  let sawInvalidApiResponse = false;

  for (const base of candidates) {
    const url = `${base}${path}`;

    try {
      const response = await fetch(url, {
        ...init,
        headers,
      });

      const rawBody = response.status === 204 ? '' : await response.text();
      const parsedBody = rawBody ? parseJson(rawBody) : undefined;

      if (!response.ok) {
        if (isErrorPayload(parsedBody) && parsedBody.error) {
          throw new ApiError(parsedBody.error, response.status);
        }

        if (rawBody && looksLikeHtml(rawBody)) {
          sawInvalidApiResponse = true;
          continue;
        }

        throw new ApiError('Помилка запиту до сервера.', response.status);
      }

      if (response.status === 204 || !rawBody) {
        return undefined as T;
      }

      if (parsedBody !== INVALID_JSON) {
        return parsedBody as T;
      }

      if (looksLikeHtml(rawBody)) {
        sawInvalidApiResponse = true;
        continue;
      }

      throw new ApiError('Сервер повернув невалідну JSON-відповідь.', response.status);
    } catch (error) {
      if (error instanceof ApiError) {
        lastApiError = error;
        if (error.status !== 0) {
          throw error;
        }
      }
    }
  }

  if (lastApiError) {
    throw lastApiError;
  }

  if (sawInvalidApiResponse) {
    throw new ApiError('Не вдалося отримати JSON з API. Перевір, чи фронтенд підключений до сервера на порту 3001.', 0);
  }

  throw new ApiError('Не вдалося підключитися до API. Перевір, чи запущений сервер на порту 3001.', 0);
};

export const api = {
  getReferenceData: () => request<ReferenceDataResponse>('/api/reference-data'),
  getDashboard: () => request<DashboardData>('/api/dashboard'),
  getAthletes: () => request<AthleteSummary[]>('/api/athletes'),
  createAthlete: (payload: AthletePayload) =>
    request<AthleteDetails>('/api/athletes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAthlete: (athleteId: string, payload: Partial<AthletePayload>) =>
    request<AthleteDetails>(`/api/athletes/${athleteId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAthlete: (athleteId: string) =>
    request<void>(`/api/athletes/${athleteId}`, {
      method: 'DELETE',
    }),
  getAthleteDetails: (athleteId: string) => request<AthleteDetails>(`/api/athletes/${athleteId}/details`),
  renewAthlete: (athleteId: string, payload: RenewPayload) =>
    request<AthleteDetails>(`/api/athletes/${athleteId}/renew`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getWorkouts: () => request<WorkoutSummary[]>('/api/workouts'),
  createWorkout: (payload: WorkoutPayload) =>
    request<WorkoutSummary[]>('/api/workouts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteWorkout: (workoutId: string) =>
    request<void>(`/api/workouts/${workoutId}`, {
      method: 'DELETE',
    }),
  addWorkoutBooking: (workoutId: string, athleteId: string) =>
    request<{ ok: true }>(`/api/workouts/${workoutId}/bookings`, {
      method: 'POST',
      body: JSON.stringify({ athleteId }),
    }),
  removeWorkoutBooking: (workoutId: string, athleteId: string) =>
    request<void>(`/api/workouts/${workoutId}/bookings/${athleteId}`, {
      method: 'DELETE',
    }),
  updateBookingReminder: (bookingId: string, payload: { reminderMethodCode: string | null; reminderOffsetCode: string | null }) =>
    request<{ ok: true }>(`/api/bookings/${bookingId}/reminder`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getCoaches: () => request<Coach[]>('/api/coaches'),
  createCoach: (payload: CoachPayload) =>
    request<Coach[]>('/api/coaches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCoach: (coachId: string, payload: Partial<CoachPayload> & { rating?: number }) =>
    request<Coach>(`/api/coaches/${coachId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCoach: (coachId: string) =>
    request<void>(`/api/coaches/${coachId}`, {
      method: 'DELETE',
    }),
  getPayments: () => request<PaymentRecord[]>('/api/payments'),
  getSettings: () => request<SettingsData>('/api/settings'),
  updateSettings: (payload: SettingsPayload) =>
    request<SettingsData>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
