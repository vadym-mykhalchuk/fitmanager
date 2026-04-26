// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AthleteDetails,
  AthleteSummary,
  Coach,
  PaymentRecord,
  ReferenceDataResponse,
  SettingsData,
  WorkoutSummary,
} from '../../shared/types';

class MockApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const apiMock = {
  getReferenceData: vi.fn(),
  getSettings: vi.fn(),
  getDashboard: vi.fn(),
  getAthletes: vi.fn(),
  createAthlete: vi.fn(),
  updateAthlete: vi.fn(),
  deleteAthlete: vi.fn(),
  getAthleteDetails: vi.fn(),
  renewAthlete: vi.fn(),
  getWorkouts: vi.fn(),
  createWorkout: vi.fn(),
  deleteWorkout: vi.fn(),
  addWorkoutBooking: vi.fn(),
  removeWorkoutBooking: vi.fn(),
  updateBookingReminder: vi.fn(),
  getCoaches: vi.fn(),
  createCoach: vi.fn(),
  updateCoach: vi.fn(),
  deleteCoach: vi.fn(),
  getPayments: vi.fn(),
  updateSettings: vi.fn(),
};

vi.mock('../../src/api', () => ({
  api: apiMock,
  ApiError: MockApiError,
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="chart-container">{children}</div>
  ),
  LineChart: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  Legend: () => null,
}));

const referenceData: ReferenceDataResponse = {
  membershipPlans: [
    { code: 'BASIC', displayName: 'BASIC', monthlyPriceCents: 80000, sortOrder: 1, isActive: true },
    { code: 'PRO', displayName: 'PRO', monthlyPriceCents: 120000, sortOrder: 2, isActive: true },
  ],
  paymentTypes: [
    {
      code: 'renewal',
      displayName: 'Продовження',
      sortOrder: 1,
      isActive: true,
      isDefaultNew: false,
      isDefaultRenewal: true,
    },
  ],
  athleteStatuses: [
    { code: 'active', displayName: 'Активний', sortOrder: 1, isActive: true, allowsAccess: true },
    {
      code: 'inactive',
      displayName: 'Неактивний',
      sortOrder: 2,
      isActive: true,
      allowsAccess: false,
    },
  ],
  workoutTypes: [
    { code: 'strength', displayName: 'Силове', sortOrder: 1, isActive: true },
    { code: 'cardio', displayName: 'Кардіо', sortOrder: 2, isActive: true },
  ],
  workoutIntensities: [
    { code: 'high', displayName: 'Висока', sortOrder: 1, isActive: true },
    { code: 'medium', displayName: 'Середня', sortOrder: 2, isActive: true },
  ],
  bookingStatuses: [
    {
      code: 'booked',
      displayName: 'Записано',
      sortOrder: 1,
      isActive: true,
      isCurrent: true,
      isHistory: false,
      isDefaultNew: true,
      canReactivate: false,
    },
  ],
  subscriptionStatuses: [
    {
      code: 'active',
      displayName: 'Активний',
      sortOrder: 1,
      isActive: true,
      isCurrent: true,
      isHistory: false,
      isDefaultNew: true,
    },
  ],
  reminderMethods: [{ code: 'push', displayName: 'Push', sortOrder: 1, isActive: true }],
  reminderOffsets: [
    { code: '15m', displayName: 'За 15 хв', minutesBefore: 15, sortOrder: 1, isActive: true },
  ],
};

const settings: SettingsData = {
  expirationThreshold: 7,
  clubName: 'FitManager HQ',
  contactEmail: 'hq@fit.ua',
  address: 'вул. Спортивна, 1',
  currentPlan: 'ENTERPRISE',
};

const athletes: AthleteSummary[] = [
  {
    id: '1',
    name: 'Олена К.',
    statusCode: 'active',
    joinDate: '2026-01-10',
    currentPlanCode: 'PRO',
    currentSubscriptionEndDate: '2026-05-10',
    lastVisit: '2026-04-10T08:00:00Z',
  },
  {
    id: '2',
    name: 'Андрій М.',
    statusCode: 'inactive',
    joinDate: '2026-01-11',
    currentPlanCode: 'BASIC',
    currentSubscriptionEndDate: '2026-04-12',
    lastVisit: null,
  },
];

const coaches: Coach[] = [
  {
    id: '1',
    name: 'Максим В.',
    specialty: 'Силові програми',
    rating: 4.9,
    uniqueClientsCount: 8,
    scheduleSlots: [{ id: 'slot-1', dayOfWeek: 1, startTime: '09:00', endTime: '18:00' }],
  },
];

const workouts: WorkoutSummary[] = [
  {
    id: '1',
    className: 'Йога відновлення',
    coachId: '1',
    trainer: 'Максим В.',
    startsAt: '2026-04-20T09:00:00Z',
    endsAt: '2026-04-20T10:00:00Z',
    capacity: 12,
    enrolledAthletes: ['1'],
    typeCode: 'cardio',
    intensityCode: 'medium',
  },
  {
    id: '2',
    className: 'Сила і координація',
    coachId: '1',
    trainer: 'Максим В.',
    startsAt: '2026-04-21T11:00:00Z',
    endsAt: '2026-04-21T12:00:00Z',
    capacity: 10,
    enrolledAthletes: [],
    typeCode: 'strength',
    intensityCode: 'high',
  },
];

const payments: PaymentRecord[] = [
  {
    id: '1',
    subscriptionId: 'sub-1',
    athleteId: '1',
    athleteName: 'Олена К.',
    amountCents: 120000,
    planCode: 'PRO',
    paidAt: '2026-04-10T10:00:00Z',
    paymentTypeCode: 'renewal',
    paymentTypeLabel: 'Продовження',
  },
];

const athleteDetails: AthleteDetails = {
  ...athletes[0],
  activeBookings: [],
  bookingHistory: [],
  visitHistory: [],
  payments,
  subscriptionHistory: [
    {
      id: 'sub-1',
      planCode: 'PRO',
      startDate: '2026-04-10',
      endDate: '2026-05-10',
      statusCode: 'active',
      createdAt: '2026-04-10T10:00:00Z',
    },
  ],
};

let activeRouter: {
  dispose: () => void;
  navigate: (to: string) => Promise<void> | void;
} | null = null;

const resetApiMocks = () => {
  Object.values(apiMock).forEach((mockFn) => mockFn.mockReset());

  apiMock.getReferenceData.mockResolvedValue(referenceData);
  apiMock.getSettings.mockResolvedValue(settings);
  apiMock.getDashboard.mockResolvedValue({
    referenceDate: '2026-04-05',
    stats: {
      activeAthletes: 12,
      monthlyRevenueCents: 250000,
      visitsToday: 4,
      workoutsToday: 2,
    },
    activityData: [],
    recentCheckins: athletes,
    upcomingWorkouts: workouts,
  });
  apiMock.getAthletes.mockResolvedValue(athletes);
  apiMock.getAthleteDetails.mockResolvedValue(athleteDetails);
  apiMock.getWorkouts.mockResolvedValue(workouts);
  apiMock.getCoaches.mockResolvedValue(coaches);
  apiMock.getPayments.mockResolvedValue(payments);
  apiMock.createAthlete.mockResolvedValue(athleteDetails);
  apiMock.updateAthlete.mockResolvedValue(athleteDetails);
  apiMock.deleteAthlete.mockResolvedValue(undefined);
  apiMock.renewAthlete.mockResolvedValue(athleteDetails);
  apiMock.createWorkout.mockResolvedValue(workouts);
  apiMock.deleteWorkout.mockResolvedValue(undefined);
  apiMock.addWorkoutBooking.mockResolvedValue({ ok: true });
  apiMock.removeWorkoutBooking.mockResolvedValue(undefined);
  apiMock.updateBookingReminder.mockResolvedValue({ ok: true });
  apiMock.createCoach.mockResolvedValue(coaches);
  apiMock.updateCoach.mockResolvedValue(coaches[0]);
  apiMock.deleteCoach.mockResolvedValue(undefined);
  apiMock.updateSettings.mockResolvedValue(settings);
};

const renderRouterAt = async (path: string) => {
  window.history.replaceState({}, '', path);
  vi.resetModules();
  const { router } = await import('../../src/app/router');
  activeRouter = router;
  return render(<RouterProvider router={router} />);
};

beforeEach(() => {
  resetApiMocks();
});

afterEach(() => {
  activeRouter?.dispose();
  activeRouter = null;
  cleanup();
});

describe('app router', () => {
  it('shows dashboard metrics with the reference date instead of calling them today', async () => {
    await renderRouterAt('/dashboard');

    await screen.findByText('Відвідування на дату зрізу');

    expect(screen.getByText(/05\.04\.2026/)).toBeInTheDocument();
    expect(screen.getByText('Відвідування на дату зрізу')).toBeInTheDocument();
    expect(screen.queryByText('Відвідування сьогодні')).not.toBeInTheDocument();
  });

  it('navigates between top-level routes and updates the view', async () => {
    await renderRouterAt('/athletes?q=Олена');

    expect(await screen.findByDisplayValue('Олена')).toBeInTheDocument();
    expect(await screen.findByText('Олена К.')).toBeInTheDocument();

    await act(async () => {
      await activeRouter?.navigate('/finances');
    });

    await waitFor(() => {
      expect(screen.getByText('Історія оплат')).toBeInTheDocument();
      expect(window.location.pathname).toBe('/finances');
    });
  });

  it('keeps schedule filters in the URL and in the controls after direct open', async () => {
    await renderRouterAt('/schedule?type=cardio&q=Йога');

    expect(await screen.findByDisplayValue('Йога')).toBeInTheDocument();
    expect(await screen.findByText('Йога відновлення')).toBeInTheDocument();
    expect(screen.queryByText('Сила і координація')).not.toBeInTheDocument();
  });

  it('opens coach detail route directly and renders the modal over the list page', async () => {
    await renderRouterAt('/coaches/1');

    expect(await screen.findByRole('heading', { name: 'Коучі' })).toBeInTheDocument();
    expect(await screen.findAllByText('Максим В.')).not.toHaveLength(0);
    expect(window.location.pathname).toBe('/coaches/1');
  });

  it('blocks invalid settings updates before calling the API', async () => {
    await renderRouterAt('/settings');

    const emailInput = await screen.findByPlaceholderText('Email');
    const saveButton = screen.getByRole('button', { name: 'Зберегти загальні зміни' });

    fireEvent.change(emailInput, { target: { value: 'bad-email' } });

    expect(
      await screen.findByText('Вкажи коректний email у форматі name@example.com.'),
    ).toBeInTheDocument();
    expect(saveButton).toBeDisabled();

    fireEvent.click(saveButton);
    expect(apiMock.updateSettings).not.toHaveBeenCalled();
  });

  it('renders the detail modal error boundary when a direct detail route fails', async () => {
    apiMock.getAthleteDetails.mockRejectedValueOnce(new MockApiError('Сервер недоступний.', 500));

    await renderRouterAt('/athletes/1');

    expect(await screen.findByText('Не вдалося відкрити картку')).toBeInTheDocument();
    expect(screen.getByText('Сервер недоступний.')).toBeInTheDocument();
  });

  it('renders the not found route for unknown URLs', async () => {
    await renderRouterAt('/no-such-page');

    expect(await screen.findByText('Сторінку не знайдено')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/no-such-page');
  });
});
