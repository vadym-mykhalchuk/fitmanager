import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  Settings,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  NavLink,
  Outlet,
  useLoaderData,
  useMatches,
  useNavigation,
} from 'react-router-dom';
import { api } from '../api';
import type {
  NotificationItem,
  NotificationType,
  ReferenceDataResponse,
  SettingsData,
} from '../../shared/types';
import {
  buildNotification,
  cx,
  formatDateTimeUtc,
  getErrorMessage,
  Modal,
} from './shared';

export type RootLoaderData = {
  referenceData: ReferenceDataResponse;
  settings: SettingsData;
};

type AppShellContextValue = {
  referenceData: ReferenceDataResponse;
  settings: SettingsData;
  addNotification: (message: string, type?: NotificationType) => void;
  refreshSharedData: () => Promise<RootLoaderData | null>;
  setSettingsData: (settings: SettingsData) => void;
};

const AppShellContext = createContext<AppShellContextValue | null>(null);

const navItems = [
  { to: '/dashboard', label: 'База', icon: LayoutDashboard },
  { to: '/athletes', label: 'Атлети', icon: Users },
  { to: '/schedule', label: 'Тренування', icon: Calendar },
  { to: '/coaches', label: 'Коучі', icon: Activity },
  { to: '/finances', label: 'Фінанси', icon: CreditCard },
] as const;

export const rootLoader = async (): Promise<RootLoaderData> => {
  const [referenceData, settings] = await Promise.all([api.getReferenceData(), api.getSettings()]);
  return { referenceData, settings };
};

export const neverRevalidate = () => false;

export const useAppShell = (): AppShellContextValue => {
  const context = useContext(AppShellContext);

  if (!context) {
    throw new Error('useAppShell must be used inside AppRootLayout');
  }

  return context;
};

export function AppRootLayout() {
  const loaderData = useLoaderData() as RootLoaderData;
  const navigation = useNavigation();
  const matches = useMatches();
  const [referenceData, setReferenceData] = useState(loaderData.referenceData);
  const [settings, setSettings] = useState(loaderData.settings);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  useEffect(() => {
    setReferenceData(loaderData.referenceData);
    setSettings(loaderData.settings);
  }, [loaderData.referenceData, loaderData.settings]);

  const addNotification = useCallback((message: string, type: NotificationType = 'info') => {
    setNotifications((current) => [buildNotification(message, type), ...current].slice(0, 40));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  }, []);

  const refreshSharedData = useCallback(async (): Promise<RootLoaderData | null> => {
    try {
      const nextData = await rootLoader();
      setReferenceData(nextData.referenceData);
      setSettings(nextData.settings);
      return nextData;
    } catch (error) {
      addNotification(getErrorMessage(error), 'error');
      return null;
    }
  }, [addNotification]);

  const title = useMemo(() => {
    for (let index = matches.length - 1; index >= 0; index -= 1) {
      const handle = matches[index].handle as { title?: string } | undefined;
      if (handle?.title) {
        return handle.title;
      }
    }

    return 'FitManager';
  }, [matches]);

  const contextValue = useMemo<AppShellContextValue>(
    () => ({
      referenceData,
      settings,
      addNotification,
      refreshSharedData,
      setSettingsData: setSettings,
    }),
    [referenceData, settings, addNotification, refreshSharedData],
  );

  return (
    <AppShellContext.Provider value={contextValue}>
      <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100 md:flex-row">
        <aside className="w-full border-r border-zinc-800 bg-zinc-900 md:w-64">
          <div className="flex items-center gap-3 p-6">
            <Dumbbell size={32} className="text-lime-400" />
            <span className="text-2xl font-black uppercase italic tracking-tighter text-white">FitManager</span>
          </div>

          <nav className="space-y-2 px-4 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cx(
                    'flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-xs font-black uppercase tracking-widest',
                    isActive ? 'bg-lime-400 text-zinc-950' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon size={20} className={isActive ? 'text-zinc-950' : 'text-zinc-500'} />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-zinc-800 p-4">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cx(
                  'flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-xs font-black uppercase tracking-widest',
                  isActive ? 'bg-lime-400 text-zinc-950' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Settings size={20} className={isActive ? 'text-zinc-950' : 'text-zinc-500'} />
                  Налаштування
                </>
              )}
            </NavLink>

            <div className="mt-4 flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-zinc-800 font-black text-white">АД</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black uppercase tracking-tight text-white">Адмін</p>
                <p className="truncate text-xs font-bold uppercase tracking-widest text-zinc-500">
                  {settings.contactEmail}
                </p>
              </div>
            </div>
          </div>
        </aside>

        <main className="flex-1">
          <header className="flex items-center justify-between px-6 py-6 md:px-8">
            <div>
              <h1 className="hidden text-3xl font-black uppercase italic tracking-tighter text-white md:block">{title}</h1>
              {navigation.state !== 'idle' && (
                <p className="mt-2 text-xs font-bold uppercase tracking-widest text-lime-400">Синхронізація з БД...</p>
              )}
            </div>

            <button
              onClick={() => setIsNotificationsOpen(true)}
              aria-label="Відкрити сповіщення"
              className="relative rounded-full p-3 text-zinc-400 hover:bg-zinc-900 hover:text-white"
            >
              <Bell size={20} />
              {notifications.some((item) => !item.read) && (
                <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-lime-400" />
              )}
            </button>
          </header>

          <div className="px-4 pb-8 md:px-8">
            <div className="mx-auto max-w-7xl">
              <Outlet />
            </div>
          </div>
        </main>

        {isNotificationsOpen && (
          <Modal onClose={() => setIsNotificationsOpen(false)} label="Сповіщення">
            <div className="flex max-h-[90vh] w-full max-w-sm flex-col rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-800 p-4">
                <h3 className="text-lg font-black uppercase tracking-tight text-white">Сповіщення</h3>
                <div className="flex items-center gap-2">
                  {notifications.some((item) => !item.read) && (
                    <button onClick={markAllAsRead} className="text-xs font-bold uppercase text-lime-400">
                      Прочитано
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsNotificationsOpen(false)}
                    aria-label="Закрити сповіщення"
                    className="text-zinc-500 hover:text-white"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={cx(
                      'flex gap-3 rounded-lg border p-3',
                      notification.read
                        ? 'border-zinc-800/50 bg-zinc-950/50'
                        : 'border-zinc-700 bg-zinc-800/30',
                    )}
                  >
                    <div className="mt-0.5">
                      {notification.type === 'success' && <CheckCircle2 size={16} className="text-lime-400" />}
                      {notification.type === 'warning' && <AlertCircle size={16} className="text-yellow-400" />}
                      {notification.type === 'error' && <XCircle size={16} className="text-red-400" />}
                      {notification.type === 'info' && <Bell size={16} className="text-blue-400" />}
                    </div>
                    <div>
                      <p className={notification.read ? 'text-zinc-400' : 'font-medium text-white'}>
                        {notification.message}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">{formatDateTimeUtc(notification.date)}</p>
                    </div>
                  </div>
                ))}

                {!notifications.length && (
                  <p className="py-8 text-center text-sm text-zinc-500">Немає нових сповіщень</p>
                )}
              </div>
            </div>
          </Modal>
        )}
      </div>
    </AppShellContext.Provider>
  );
}

export default AppRootLayout;
