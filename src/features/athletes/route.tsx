import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  Outlet,
  useLoaderData,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { api, ApiError } from '../../api';
import { useAppShell } from '../../app/root';
import {
  ConfirmationDialog,
  Modal,
  MissingEntityModal,
  Panel,
  cx,
  formatCurrency,
  formatDateTimeUtc,
  formatWorkoutWindow,
  getActiveReferenceItems,
  getAthleteStatusDotClass,
  getAthleteStatusMeta,
  getDefaultAthleteStatusCode,
  getDefaultBookingStatusLabel,
  getErrorMessage,
  getFirstActiveReferenceCode,
  getInitials,
  getMembershipPlanPrice,
  getPlanBadgeClass,
  getReferenceDisplayName,
  getRelativeVisitLabel,
  getSubscriptionStatus,
  getToggledAthleteStatusCode,
} from '../../app/shared';
import type {
  AthleteDetails,
  AthletePayload,
  AthleteSummary,
  ReminderMethod,
  ReminderOffset,
  WorkoutSummary,
} from '../../../shared/types';
import type {
  AthleteDetailLoaderData,
  AthletesLoaderData,
  AthletesRouteContext,
} from './loaders';
import { buildAthletesLocation, updateSearchParam } from './routing';

export function AthletesRoute() {
  const initialAthletes = useLoaderData() as AthletesLoaderData;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { referenceData, settings, addNotification } = useAppShell();
  const [athletes, setAthletes] = useState(initialAthletes);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [athletePendingDelete, setAthletePendingDelete] = useState<AthleteSummary | null>(null);
  const [newAthlete, setNewAthlete] = useState<AthletePayload>({
    name: '',
    planCode: '',
    statusCode: '',
  });

  useEffect(() => {
    setAthletes(initialAthletes);
  }, [initialAthletes]);

  const activeMembershipPlans = useMemo(
    () => getActiveReferenceItems(referenceData.membershipPlans),
    [referenceData.membershipPlans],
  );
  const activeAthleteStatuses = useMemo(
    () => getActiveReferenceItems(referenceData.athleteStatuses),
    [referenceData.athleteStatuses],
  );
  const defaultPlanCode = getFirstActiveReferenceCode(referenceData.membershipPlans);
  const defaultAthleteStatusCode = getDefaultAthleteStatusCode(referenceData.athleteStatuses);
  const searchTerm = searchParams.get('q') ?? '';

  useEffect(() => {
    setNewAthlete((current) => {
      const nextPlanCode = activeMembershipPlans.some((plan) => plan.code === current.planCode)
        ? current.planCode
        : defaultPlanCode;
      const nextStatusCode = activeAthleteStatuses.some((status) => status.code === current.statusCode)
        ? current.statusCode
        : defaultAthleteStatusCode;

      if (current.planCode === nextPlanCode && current.statusCode === nextStatusCode) {
        return current;
      }

      return {
        ...current,
        planCode: nextPlanCode,
        statusCode: nextStatusCode,
      };
    });
  }, [activeAthleteStatuses, activeMembershipPlans, defaultAthleteStatusCode, defaultPlanCode]);

  const filteredAthletes = useMemo(() => {
    const value = searchTerm.trim().toLowerCase();

    if (!value) {
      return athletes;
    }

    return athletes.filter((athlete) => {
      const planLabel = getReferenceDisplayName(referenceData.membershipPlans, athlete.currentPlanCode).toLowerCase();
      return (
        athlete.name.toLowerCase().includes(value) ||
        planLabel.includes(value) ||
        (athlete.currentPlanCode ?? '').toLowerCase().includes(value)
      );
    });
  }, [athletes, referenceData.membershipPlans, searchTerm]);

  const refreshAthletes = async (): Promise<AthleteSummary[] | null> => {
    try {
      const data = await api.getAthletes();
      setAthletes(data);
      return data;
    } catch (error) {
      addNotification(getErrorMessage(error), 'error');
      return null;
    }
  };

  const createAthlete = async (payload: AthletePayload): Promise<AthleteDetails | null> => {
    try {
      const created = await api.createAthlete(payload);
      await refreshAthletes();
      addNotification(`Атлета ${created.name} успішно додано до бази.`, 'success');
      return created;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return null;
    }
  };

  const updateAthlete = async (athleteId: string, payload: Partial<AthletePayload>): Promise<AthleteDetails | null> => {
    try {
      const updated = await api.updateAthlete(athleteId, payload);
      await refreshAthletes();
      addNotification('Дані атлета оновлено.', 'success');
      return updated;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return null;
    }
  };

  const deleteAthlete = async (athleteId: string): Promise<boolean> => {
    try {
      await api.deleteAthlete(athleteId);
      await refreshAthletes();
      addNotification('Атлета видалено з бази.', 'success');
      return true;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return false;
    }
  };

  return (
    <>
      <Panel
        title="База Атлетів"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={searchTerm}
                onChange={(event) =>
                  setSearchParams(updateSearchParam(searchParams, 'q', event.target.value), { replace: true })
                }
                placeholder="Пошук..."
                className="rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-4 text-sm text-white placeholder:text-zinc-600"
              />
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="rounded-xl bg-lime-400 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-zinc-950"
            >
              Додати
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800 text-left text-xs font-bold uppercase tracking-widest text-zinc-500">
                <th className="py-3 pr-4">Атлет</th>
                <th className="py-3 pr-4">План</th>
                <th className="py-3 pr-4">Статус</th>
                <th className="py-3 pr-4">Діє до</th>
                <th className="py-3 pr-4">Останній візит</th>
                <th className="py-3 text-right">Дії</th>
              </tr>
            </thead>
            <tbody>
              {filteredAthletes.map((athlete) => {
                const subscriptionStatus = getSubscriptionStatus(
                  athlete.currentSubscriptionEndDate,
                  settings.expirationThreshold,
                );

                return (
                  <tr key={athlete.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/20">
                    <td className="py-4 pr-4">
                      <button
                        type="button"
                        onClick={() => navigate(buildAthletesLocation(searchParams, athlete.id))}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-800 font-black text-zinc-300">
                          {getInitials(athlete.name)}
                        </div>
                        <div>
                          <p className="font-bold uppercase tracking-tight text-white">{athlete.name}</p>
                          {subscriptionStatus.isExpiring && (
                            <p className={cx('text-xs font-bold uppercase tracking-widest', subscriptionStatus.color)}>
                              {subscriptionStatus.label}
                            </p>
                          )}
                        </div>
                      </button>
                    </td>
                    <td className="py-4 pr-4">
                      <span
                        className={cx(
                          'rounded px-2 py-1 text-xs font-black uppercase tracking-widest',
                          getPlanBadgeClass(referenceData.membershipPlans, athlete.currentPlanCode),
                        )}
                      >
                        {getReferenceDisplayName(referenceData.membershipPlans, athlete.currentPlanCode)}
                      </span>
                    </td>
                    <td className="py-4 pr-4">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          const nextStatus = getToggledAthleteStatusCode(referenceData.athleteStatuses, athlete.statusCode);
                          if (nextStatus) {
                            void updateAthlete(athlete.id, { statusCode: nextStatus });
                          }
                        }}
                        className="flex items-center gap-2"
                        aria-label={`Перемкнути статус атлета ${athlete.name}`}
                      >
                        <span
                          className={cx(
                            'h-2.5 w-2.5 rounded-full',
                            getAthleteStatusDotClass(referenceData.athleteStatuses, athlete.statusCode),
                          )}
                        />
                        <span className="text-xs font-bold uppercase tracking-widest text-zinc-300">
                          {getAthleteStatusMeta(referenceData.athleteStatuses, athlete.statusCode).label}
                        </span>
                      </button>
                    </td>
                    <td className="py-4 pr-4 text-sm font-mono text-zinc-300">{athlete.currentSubscriptionEndDate ?? '---'}</td>
                    <td className="py-4 pr-4 text-sm font-mono text-zinc-400">{getRelativeVisitLabel(athlete.lastVisit)}</td>
                    <td className="py-4 text-right">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          setAthletePendingDelete(athlete);
                        }}
                        type="button"
                        aria-label={`Видалити атлета ${athlete.name}`}
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <X size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filteredAthletes.length && (
            <p className="py-8 text-center text-sm font-bold uppercase tracking-widest text-zinc-500">
              Атлетів не знайдено
            </p>
          )}
        </div>
      </Panel>

      {isAddModalOpen && (
        <Modal onClose={() => setIsAddModalOpen(false)} label="Новий атлет">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-black uppercase tracking-tight text-white">Новий Атлет</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Закрити форму нового атлета"
                className="text-zinc-500 hover:text-white"
              >
                <X size={22} />
              </button>
            </div>

            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void createAthlete(newAthlete).then((created) => {
                  if (!created) {
                    return;
                  }

                  setIsAddModalOpen(false);
                  setNewAthlete({
                    name: '',
                    planCode: defaultPlanCode,
                    statusCode: defaultAthleteStatusCode,
                  });
                });
              }}
            >
              <input
                required
                value={newAthlete.name}
                onChange={(event) => setNewAthlete((current) => ({ ...current, name: event.target.value }))}
                placeholder="Ім'я та прізвище"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <select
                value={newAthlete.planCode}
                onChange={(event) => setNewAthlete((current) => ({ ...current, planCode: event.target.value }))}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              >
                {activeMembershipPlans.map((plan) => (
                  <option key={plan.code} value={plan.code}>
                    {plan.displayName}
                  </option>
                ))}
              </select>
              <select
                value={newAthlete.statusCode}
                onChange={(event) => setNewAthlete((current) => ({ ...current, statusCode: event.target.value }))}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              >
                {activeAthleteStatuses.map((status) => (
                  <option key={status.code} value={status.code}>
                    {status.displayName}
                  </option>
                ))}
              </select>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 rounded-xl border border-zinc-700 px-4 py-3 text-xs font-black uppercase tracking-widest text-white"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-lime-400 px-4 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
                >
                  Зберегти
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      <ConfirmationDialog
        open={Boolean(athletePendingDelete)}
        title="Видалити атлета"
        message={
          athletePendingDelete
            ? `Атлет ${athletePendingDelete.name} буде видалений без можливості відновлення.`
            : ''
        }
        confirmLabel="Видалити"
        onCancel={() => setAthletePendingDelete(null)}
        onConfirm={() => {
          if (!athletePendingDelete) {
            return;
          }

          void deleteAthlete(athletePendingDelete.id).then((success) => {
            if (success) {
              setAthletePendingDelete(null);
            }
          });
        }}
      />

      <Outlet context={{ refreshAthletes } satisfies AthletesRouteContext} />
    </>
  );
}

export function AthleteDetailRoute() {
  const { athleteId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const loaderData = useLoaderData() as AthleteDetailLoaderData;
  const { refreshAthletes } = useOutletContext<AthletesRouteContext>();
  const { referenceData, settings, addNotification } = useAppShell();
  const [selectedAthlete, setSelectedAthlete] = useState(loaderData.athlete);
  const [workouts, setWorkouts] = useState(loaderData.workouts);
  const [workoutToBook, setWorkoutToBook] = useState('');
  const [isRenewing, setIsRenewing] = useState(false);
  const [renewPlanCode, setRenewPlanCode] = useState('');
  const [renewMonths, setRenewMonths] = useState(1);
  const [settingReminderFor, setSettingReminderFor] = useState<string | null>(null);
  const [reminderMethodCode, setReminderMethodCode] = useState<ReminderMethod>('');
  const [reminderOffsetCode, setReminderOffsetCode] = useState<ReminderOffset>('');

  useEffect(() => {
    setSelectedAthlete(loaderData.athlete);
    setWorkouts(loaderData.workouts);
  }, [loaderData.athlete, loaderData.workouts]);

  const activeMembershipPlans = useMemo(
    () => getActiveReferenceItems(referenceData.membershipPlans),
    [referenceData.membershipPlans],
  );
  const activeBookingStatuses = useMemo(
    () => getActiveReferenceItems(referenceData.bookingStatuses),
    [referenceData.bookingStatuses],
  );
  const activeReminderMethods = useMemo(
    () => getActiveReferenceItems(referenceData.reminderMethods),
    [referenceData.reminderMethods],
  );
  const activeReminderOffsets = useMemo(
    () => getActiveReferenceItems(referenceData.reminderOffsets),
    [referenceData.reminderOffsets],
  );
  const defaultPlanCode = getFirstActiveReferenceCode(referenceData.membershipPlans);
  const defaultReminderMethodCode = getFirstActiveReferenceCode(referenceData.reminderMethods);
  const defaultReminderOffsetCode = getFirstActiveReferenceCode(referenceData.reminderOffsets);
  const defaultBookingStatusLabel = getDefaultBookingStatusLabel(referenceData.bookingStatuses);

  useEffect(() => {
    if (selectedAthlete) {
      setRenewPlanCode(selectedAthlete.currentPlanCode ?? defaultPlanCode);
    }
  }, [defaultPlanCode, selectedAthlete]);

  useEffect(() => {
    if (!reminderMethodCode || !activeReminderMethods.some((method) => method.code === reminderMethodCode)) {
      setReminderMethodCode(defaultReminderMethodCode);
    }
  }, [activeReminderMethods, defaultReminderMethodCode, reminderMethodCode]);

  useEffect(() => {
    if (!reminderOffsetCode || !activeReminderOffsets.some((offset) => offset.code === reminderOffsetCode)) {
      setReminderOffsetCode(defaultReminderOffsetCode);
    }
  }, [activeReminderOffsets, defaultReminderOffsetCode, reminderOffsetCode]);

  const closeModal = () => navigate(buildAthletesLocation(searchParams));

  const refreshAthleteDetails = async (): Promise<AthleteDetails | null> => {
    if (!athleteId) {
      return null;
    }

    try {
      const details = await api.getAthleteDetails(athleteId);
      setSelectedAthlete(details);
      return details;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return null;
    }
  };

  const refreshWorkouts = async (): Promise<WorkoutSummary[] | null> => {
    try {
      const data = await api.getWorkouts();
      setWorkouts(data);
      return data;
    } catch (error) {
      addNotification(getErrorMessage(error), 'error');
      return null;
    }
  };

  if (!selectedAthlete) {
    return (
      <MissingEntityModal
        title="Атлета не знайдено"
        message="Цей запис більше не існує або URL некоректний."
        onClose={closeModal}
      />
    );
  }

  const availableWorkouts = workouts.filter(
    (workout) =>
      !workout.enrolledAthletes.includes(selectedAthlete.id) &&
      workout.enrolledAthletes.length < workout.capacity,
  );

  const renewAthlete = async () => {
    try {
      const updated = await api.renewAthlete(selectedAthlete.id, {
        planCode: renewPlanCode,
        months: renewMonths,
      });
      setSelectedAthlete(updated);
      setIsRenewing(false);
      await refreshAthletes();
      addNotification(
        `Абонемент продовжено. Нова дата: ${updated.currentSubscriptionEndDate ?? 'не вказано'}`,
        'success',
      );
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    }
  };

  const bookAthlete = async () => {
    if (!workoutToBook) {
      return;
    }

    try {
      await api.addWorkoutBooking(workoutToBook, selectedAthlete.id);
      addNotification('Запис на тренування успішно створено.', 'success');
      await Promise.all([refreshAthleteDetails(), refreshWorkouts()]);
      setWorkoutToBook('');
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    }
  };

  const cancelBooking = async (workoutId: string) => {
    try {
      await api.removeWorkoutBooking(workoutId, selectedAthlete.id);
      addNotification('Запис на тренування скасовано.', 'warning');
      await Promise.all([refreshAthleteDetails(), refreshWorkouts()]);
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    }
  };

  const saveReminder = async (
    bookingId: string,
    reminderMethod: ReminderMethod | null,
    reminderOffset: ReminderOffset | null,
  ) => {
    try {
      await api.updateBookingReminder(bookingId, {
        reminderMethodCode: reminderMethod,
        reminderOffsetCode: reminderOffset,
      });
      addNotification(
        reminderMethod && reminderOffset ? 'Нагадування оновлено.' : 'Нагадування видалено.',
        'success',
      );
      await refreshAthleteDetails();
      setSettingReminderFor(null);
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    }
  };

  return (
    <Modal onClose={closeModal} label={selectedAthlete.name}>
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h3 className="text-3xl font-black uppercase tracking-tight text-white">{selectedAthlete.name}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span
                className={cx(
                  'rounded px-3 py-1 text-xs font-black uppercase tracking-widest',
                  getPlanBadgeClass(referenceData.membershipPlans, selectedAthlete.currentPlanCode),
                )}
              >
                {getReferenceDisplayName(referenceData.membershipPlans, selectedAthlete.currentPlanCode)}
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                {getAthleteStatusMeta(referenceData.athleteStatuses, selectedAthlete.statusCode).label}
              </span>
            </div>
          </div>
          <button type="button" onClick={closeModal} aria-label="Закрити картку атлета" className="text-zinc-500 hover:text-white">
            <X size={24} />
          </button>
        </div>
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Дата реєстрації</p>
              <p className="mt-2 text-xl font-black font-mono text-white">{selectedAthlete.joinDate}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Поточний абонемент</p>
                  <p className="mt-2 text-xl font-black font-mono text-white">
                    {selectedAthlete.currentSubscriptionEndDate ?? 'Невідомо'}
                  </p>
                  <p
                    className={cx(
                      'mt-1 text-xs font-bold uppercase tracking-widest',
                      getSubscriptionStatus(selectedAthlete.currentSubscriptionEndDate, settings.expirationThreshold).color,
                    )}
                  >
                    {getSubscriptionStatus(selectedAthlete.currentSubscriptionEndDate, settings.expirationThreshold).label}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setRenewPlanCode(selectedAthlete.currentPlanCode ?? defaultPlanCode);
                    setIsRenewing((current) => !current);
                  }}
                  className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-black uppercase tracking-widest text-white"
                >
                  Продовжити
                </button>
              </div>
            </div>
          </div>

          {isRenewing && (
            <div className="rounded-xl border border-lime-400/30 bg-zinc-950 p-4">
              <div className="grid gap-3 md:grid-cols-3">
                <select
                  value={renewPlanCode}
                  onChange={(event) => setRenewPlanCode(event.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-white"
                >
                  {activeMembershipPlans.map((plan) => (
                    <option key={plan.code} value={plan.code}>
                      {plan.displayName}
                    </option>
                  ))}
                </select>
                <select
                  value={renewMonths}
                  onChange={(event) => setRenewMonths(Number(event.target.value))}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-white"
                >
                  {[1, 3, 6, 12].map((months) => (
                    <option key={months} value={months}>
                      {months} міс
                    </option>
                  ))}
                </select>
                <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-black font-mono text-lime-400">
                  {formatCurrency(getMembershipPlanPrice(referenceData.membershipPlans, renewPlanCode) * renewMonths)}
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setIsRenewing(false)}
                  className="flex-1 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-black uppercase tracking-widest text-white"
                >
                  Скасувати
                </button>
                <button
                  onClick={() => void renewAthlete()}
                  className="flex-1 rounded-lg bg-lime-400 px-3 py-2 text-xs font-black uppercase tracking-widest text-zinc-950"
                >
                  Оплатити
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <Panel title="Активні бронювання">
                <div className="space-y-3">
                  {selectedAthlete.activeBookings.map((booking) => (
                    <div key={booking.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold uppercase tracking-tight text-white">{booking.workoutName}</p>
                          <p className="mt-1 text-xs font-mono text-zinc-500">
                            {formatWorkoutWindow(booking.startsAt, booking.endsAt)} • {booking.trainer}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-lime-400/10 px-2 py-1 text-xs font-bold uppercase tracking-widest text-lime-400">
                            {getReferenceDisplayName(activeBookingStatuses, booking.statusCode) || defaultBookingStatusLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => void cancelBooking(booking.workoutId)}
                            aria-label={`Скасувати запис на ${booking.workoutName}`}
                            className="text-zinc-500 hover:text-red-400"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 border-t border-zinc-800/70 pt-3">
                        {settingReminderFor === booking.id ? (
                          <div className="flex flex-wrap gap-2">
                            <select
                              value={reminderMethodCode}
                              onChange={(event) => setReminderMethodCode(event.target.value as ReminderMethod)}
                              className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-white"
                            >
                              {activeReminderMethods.map((method) => (
                                <option key={method.code} value={method.code}>
                                  {method.displayName}
                                </option>
                              ))}
                            </select>
                            <select
                              value={reminderOffsetCode}
                              onChange={(event) => setReminderOffsetCode(event.target.value as ReminderOffset)}
                              className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-white"
                            >
                              {activeReminderOffsets.map((offset) => (
                                <option key={offset.code} value={offset.code}>
                                  {offset.displayName}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => void saveReminder(booking.id, reminderMethodCode, reminderOffsetCode)}
                              className="text-xs font-black uppercase tracking-widest text-lime-400"
                            >
                              Зберегти
                            </button>
                            <button
                              onClick={() => setSettingReminderFor(null)}
                              className="text-xs font-black uppercase tracking-widest text-zinc-500"
                            >
                              Скасувати
                            </button>
                          </div>
                        ) : booking.reminderMethodCode && booking.reminderOffsetCode ? (
                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="text-zinc-400">
                              Нагадування: {getReferenceDisplayName(referenceData.reminderMethods, booking.reminderMethodCode)}{' '}
                              {getReferenceDisplayName(referenceData.reminderOffsets, booking.reminderOffsetCode).toLowerCase()}
                            </span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setReminderMethodCode(booking.reminderMethodCode ?? defaultReminderMethodCode);
                                  setReminderOffsetCode(booking.reminderOffsetCode ?? defaultReminderOffsetCode);
                                  setSettingReminderFor(booking.id);
                                }}
                                className="font-black uppercase tracking-widest text-zinc-500"
                              >
                                Змінити
                              </button>
                              <button
                                onClick={() => void saveReminder(booking.id, null, null)}
                                className="font-black uppercase tracking-widest text-zinc-500 hover:text-red-400"
                              >
                                Видалити
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setReminderMethodCode(defaultReminderMethodCode);
                              setReminderOffsetCode(defaultReminderOffsetCode);
                              setSettingReminderFor(booking.id);
                            }}
                            className="text-xs font-black uppercase tracking-widest text-lime-400"
                          >
                            Додати нагадування
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {!selectedAthlete.activeBookings.length && (
                    <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">Немає активних бронювань</p>
                  )}
                </div>
                <div className="mt-4 flex gap-2">
                  <select
                    value={workoutToBook}
                    onChange={(event) => setWorkoutToBook(event.target.value)}
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="">Оберіть тренування...</option>
                    {availableWorkouts.map((workout) => (
                      <option key={workout.id} value={workout.id}>
                        {workout.className} ({formatWorkoutWindow(workout.startsAt, workout.endsAt)})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => void bookAthlete()}
                    disabled={!workoutToBook}
                    className="rounded-lg bg-lime-400 px-4 py-2 text-xs font-black uppercase tracking-widest text-zinc-950 disabled:opacity-50"
                  >
                    Записати
                  </button>
                </div>
              </Panel>
              <Panel title="Історія бронювань">
                <div className="space-y-2">
                  {selectedAthlete.bookingHistory.map((booking) => (
                    <div key={booking.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
                      <div>
                        <p className="font-bold uppercase tracking-tight text-white">{booking.workoutName}</p>
                        <p className="text-xs font-mono text-zinc-500">{formatWorkoutWindow(booking.startsAt, booking.endsAt)}</p>
                      </div>
                      <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                        {getReferenceDisplayName(referenceData.bookingStatuses, booking.statusCode)}
                      </span>
                    </div>
                  ))}
                  {!selectedAthlete.bookingHistory.length && (
                    <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">Історія порожня</p>
                  )}
                </div>
              </Panel>
            </div>

            <div className="space-y-6">
              <Panel title="Історія відвідувань">
                <div className="space-y-2">
                  {selectedAthlete.visitHistory.map((visit) => (
                    <div key={visit.id} className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
                      <p className="font-mono text-sm text-zinc-300">{formatDateTimeUtc(visit.visitedAt)}</p>
                      <p className="mt-1 text-xs font-bold uppercase tracking-widest text-zinc-500">
                        {visit.kind === 'workout' && visit.workoutName
                          ? `Тренування: ${visit.workoutName}`
                          : 'Загальний check-in'}
                      </p>
                    </div>
                  ))}
                  {!selectedAthlete.visitHistory.length && (
                    <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">Історія порожня</p>
                  )}
                </div>
              </Panel>

              <Panel title="Історія оплат">
                <div className="space-y-2">
                  {selectedAthlete.payments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
                      <div>
                        <p className="font-bold uppercase tracking-tight text-white">
                          {payment.paymentTypeLabel} ({getReferenceDisplayName(referenceData.membershipPlans, payment.planCode)})
                        </p>
                        <p className="text-xs font-mono text-zinc-500">{formatDateTimeUtc(payment.paidAt)}</p>
                      </div>
                      <span className="font-black font-mono text-lime-400">{formatCurrency(payment.amountCents)}</span>
                    </div>
                  ))}
                  {!selectedAthlete.payments.length && (
                    <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">Немає платежів</p>
                  )}
                </div>
              </Panel>

              <Panel title="Історія абонементів">
                <div className="space-y-2">
                  {selectedAthlete.subscriptionHistory.map((subscription) => (
                    <div key={subscription.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
                      <div>
                        <p className="font-bold uppercase tracking-tight text-white">
                          {getReferenceDisplayName(referenceData.membershipPlans, subscription.planCode)}
                        </p>
                        <p className="text-xs font-mono text-zinc-500">
                          {subscription.startDate} → {subscription.endDate}
                        </p>
                      </div>
                      <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                        {getReferenceDisplayName(referenceData.subscriptionStatuses, subscription.statusCode)}
                      </span>
                    </div>
                  ))}
                  {!selectedAthlete.subscriptionHistory.length && (
                    <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">Історія порожня</p>
                  )}
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
