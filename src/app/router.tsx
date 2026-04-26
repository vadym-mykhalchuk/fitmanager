import { createBrowserRouter, redirect } from 'react-router-dom';
import AppRootLayout, { neverRevalidate, rootLoader } from './root';
import {
  DetailModalErrorBoundary,
  NotFoundRoute,
  RootErrorBoundary,
  RouteErrorBoundary,
} from './error-boundaries';
import { dashboardLoader } from '../features/dashboard/loader';
import { athleteDetailLoader, athletesLoader } from '../features/athletes/loaders';
import { coachDetailLoader, coachesLoader } from '../features/coaches/loaders';
import { financesLoader } from '../features/finances/loader';
import { scheduleLoader, workoutDetailLoader } from '../features/schedule/loaders';
import { settingsLoader } from '../features/settings/loader';

const loadDashboardRoute = async () => {
  const module = await import('../features/dashboard/page');
  return { Component: module.DashboardRoute };
};

const loadAthletesRoute = async () => {
  const module = await import('../features/athletes/route');
  return { Component: module.AthletesRoute };
};

const loadAthleteDetailRoute = async () => {
  const module = await import('../features/athletes/route');
  return { Component: module.AthleteDetailRoute };
};

const loadScheduleRoute = async () => {
  const module = await import('../features/schedule/route');
  return { Component: module.ScheduleRoute };
};

const loadWorkoutDetailRoute = async () => {
  const module = await import('../features/schedule/route');
  return { Component: module.WorkoutDetailRoute };
};

const loadCoachesRoute = async () => {
  const module = await import('../features/coaches/route');
  return { Component: module.CoachesRoute };
};

const loadCoachDetailRoute = async () => {
  const module = await import('../features/coaches/route');
  return { Component: module.CoachDetailRoute };
};

const loadFinancesRoute = async () => {
  const module = await import('../features/finances/page');
  return { Component: module.FinancesRoute };
};

const loadSettingsRoute = async () => {
  const module = await import('../features/settings/page');
  return { Component: module.SettingsRoute };
};

export const router = createBrowserRouter([
  {
    path: '/',
    loader: rootLoader,
    shouldRevalidate: neverRevalidate,
    element: <AppRootLayout />,
    errorElement: <RootErrorBoundary />,
    children: [
      {
        index: true,
        loader: () => redirect('/dashboard'),
      },
      {
        path: 'dashboard',
        loader: dashboardLoader,
        lazy: loadDashboardRoute,
        errorElement: <RouteErrorBoundary />,
        handle: { title: 'База / Огляд' },
      },
      {
        path: 'athletes',
        loader: athletesLoader,
        lazy: loadAthletesRoute,
        errorElement: <RouteErrorBoundary />,
        handle: { title: 'База атлетів' },
        children: [
          {
            path: ':athleteId',
            loader: athleteDetailLoader,
            lazy: loadAthleteDetailRoute,
            errorElement: <DetailModalErrorBoundary />,
          },
        ],
      },
      {
        path: 'schedule',
        loader: scheduleLoader,
        lazy: loadScheduleRoute,
        errorElement: <RouteErrorBoundary />,
        handle: { title: 'Розклад тренувань' },
        children: [
          {
            path: ':workoutId',
            loader: workoutDetailLoader,
            lazy: loadWorkoutDetailRoute,
            errorElement: <DetailModalErrorBoundary />,
          },
        ],
      },
      {
        path: 'coaches',
        loader: coachesLoader,
        lazy: loadCoachesRoute,
        errorElement: <RouteErrorBoundary />,
        handle: { title: 'Наші коучі' },
        children: [
          {
            path: ':coachId',
            loader: coachDetailLoader,
            lazy: loadCoachDetailRoute,
            errorElement: <DetailModalErrorBoundary />,
          },
        ],
      },
      {
        path: 'finances',
        loader: financesLoader,
        lazy: loadFinancesRoute,
        errorElement: <RouteErrorBoundary />,
        handle: { title: 'Фінанси' },
      },
      {
        path: 'settings',
        loader: settingsLoader,
        lazy: loadSettingsRoute,
        errorElement: <RouteErrorBoundary />,
        handle: { title: 'Налаштування системи' },
      },
      {
        path: '*',
        element: <NotFoundRoute />,
        handle: { title: '404' },
      },
    ],
  },
]);
