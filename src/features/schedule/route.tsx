import { useEffect, useMemo, useState } from 'react';
import { Flame, Plus, Search, X, XCircle } from 'lucide-react';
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
  WorkoutFormState,
  buildUtcTimestamp,
  cx,
  formatWorkoutWindow,
  getActiveReferenceItems,
  getErrorMessage,
  getFirstActiveReferenceCode,
  getInitials,
  getPrimaryIntensityCode,
  getReferenceDisplayName,
  getWorkoutSearchLabel,
  getWorkoutTypeBadgeClass,
} from '../../app/shared';
import type { WorkoutPayload, WorkoutSummary } from '../../../shared/types';
import type { ScheduleParentData, ScheduleRouteContext, WorkoutDetailData } from './loaders';
import { buildScheduleLocation, updateScheduleSearchParams } from './routing';

export function ScheduleRoute() {
  const loaderData = useLoaderData() as ScheduleParentData;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { referenceData, addNotification } = useAppShell();
  const [workouts, setWorkouts] = useState(loaderData.workouts);
  const [coaches, setCoaches] = useState(loaderData.coaches);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [workoutPendingDelete, setWorkoutPendingDelete] = useState<WorkoutSummary | null>(null);
  const [newWorkout, setNewWorkout] = useState<WorkoutFormState>({
    className: '',
    coachId: loaderData.coaches[0]?.id ?? '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '09:00',
    endTime: '10:00',
    capacity: 20,
    typeCode: '',
    intensityCode: '',
  });

  useEffect(() => {
    setWorkouts(loaderData.workouts);
    setCoaches(loaderData.coaches);
  }, [loaderData.coaches, loaderData.workouts]);

  const activeWorkoutTypes = useMemo(
    () => getActiveReferenceItems(referenceData.workoutTypes),
    [referenceData.workoutTypes],
  );
  const activeWorkoutIntensities = useMemo(
    () => getActiveReferenceItems(referenceData.workoutIntensities),
    [referenceData.workoutIntensities],
  );
  const defaultWorkoutTypeCode = getFirstActiveReferenceCode(referenceData.workoutTypes);
  const defaultWorkoutIntensityCode = getFirstActiveReferenceCode(referenceData.workoutIntensities);
  const searchTerm = searchParams.get('q') ?? '';
  const currentFilter = searchParams.get('type') ?? '__all__';
  const filter = activeWorkoutTypes.some((type) => type.code === currentFilter) ? currentFilter : '__all__';

  useEffect(() => {
    setNewWorkout((current) => {
      const nextCoachId = current.coachId || coaches[0]?.id || '';
      const nextTypeCode = activeWorkoutTypes.some((type) => type.code === current.typeCode)
        ? current.typeCode
        : defaultWorkoutTypeCode;
      const nextIntensityCode = activeWorkoutIntensities.some((item) => item.code === current.intensityCode)
        ? current.intensityCode
        : defaultWorkoutIntensityCode;

      if (
        current.coachId === nextCoachId &&
        current.typeCode === nextTypeCode &&
        current.intensityCode === nextIntensityCode
      ) {
        return current;
      }

      return {
        ...current,
        coachId: nextCoachId,
        typeCode: nextTypeCode,
        intensityCode: nextIntensityCode,
      };
    });
  }, [activeWorkoutIntensities, activeWorkoutTypes, coaches, defaultWorkoutIntensityCode, defaultWorkoutTypeCode]);

  const filteredWorkouts = workouts.filter(
    (workout) =>
      (filter === '__all__' || workout.typeCode === filter) &&
      (!searchTerm.trim() || getWorkoutSearchLabel(workout, referenceData).includes(searchTerm.trim().toLowerCase())),
  );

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

  const createWorkout = async (payload: WorkoutPayload) => {
    try {
      await api.createWorkout(payload);
      await refreshWorkouts();
      addNotification(`Тренування "${payload.className}" створено.`, 'success');
      return true;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return false;
    }
  };

  const deleteWorkout = async (workoutId: string) => {
    try {
      await api.deleteWorkout(workoutId);
      await refreshWorkouts();
      addNotification('Тренування видалено.', 'success');
      return true;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return false;
    }
  };

  return (
    <>
      <Panel
        title="Тренування"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={searchTerm}
                onChange={(event) =>
                  setSearchParams(updateScheduleSearchParams(searchParams, { q: event.target.value }), { replace: true })
                }
                placeholder="Пошук..."
                className="rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-4 text-sm text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="flex overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-1">
              <button
                onClick={() =>
                  setSearchParams(updateScheduleSearchParams(searchParams, { type: '__all__' }), { replace: true })
                }
                className={cx(
                  'rounded-lg px-3 py-2 text-xs font-black uppercase tracking-widest',
                  filter === '__all__' ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                )}
              >
                Всі
              </button>
              {activeWorkoutTypes.map((type) => (
                <button
                  key={type.code}
                  onClick={() =>
                    setSearchParams(updateScheduleSearchParams(searchParams, { type: type.code }), { replace: true })
                  }
                  className={cx(
                    'rounded-lg px-3 py-2 text-xs font-black uppercase tracking-widest',
                    filter === type.code ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                  )}
                >
                  {type.displayName}
                </button>
              ))}
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="rounded-xl bg-lime-400 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-zinc-950"
            >
              Нове
            </button>
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredWorkouts.map((workout) => (
            <article key={workout.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 hover:border-lime-400/40">
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cx(
                    'rounded px-2 py-1 text-xs font-black uppercase tracking-widest',
                    getWorkoutTypeBadgeClass(referenceData.workoutTypes, workout.typeCode),
                  )}
                >
                  {getReferenceDisplayName(referenceData.workoutTypes, workout.typeCode)}
                </span>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    setWorkoutPendingDelete(workout);
                  }}
                  type="button"
                  aria-label={`Видалити тренування ${workout.className}`}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <X size={16} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => navigate(buildScheduleLocation(searchParams, workout.id))}
                className="w-full text-left"
                aria-label={`Відкрити тренування ${workout.className}`}
              >
                <p className="mt-4 text-xl font-black uppercase tracking-tight text-white">{workout.className}</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-widest text-zinc-500">{workout.trainer}</p>
                <div className="mt-4 space-y-1 text-sm font-mono text-zinc-300">
                  <p>{formatWorkoutWindow(workout.startsAt, workout.endsAt)}</p>
                  <p>
                    {workout.enrolledAthletes.length}/{workout.capacity}
                  </p>
                </div>
                {workout.intensityCode === getPrimaryIntensityCode(referenceData.workoutIntensities) && (
                  <Flame size={14} className="mt-3 text-orange-500" />
                )}
              </button>
            </article>
          ))}
        </div>
        {!filteredWorkouts.length && (
          <p className="pt-6 text-center text-sm font-bold uppercase tracking-widest text-zinc-500">
            Тренування не знайдено
          </p>
        )}
      </Panel>

      {isAddModalOpen && (
        <Modal onClose={() => setIsAddModalOpen(false)} label="Нове тренування">
          <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-black uppercase tracking-tight text-white">Нове Тренування</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Закрити форму нового тренування"
                className="text-zinc-500 hover:text-white"
              >
                <X size={22} />
              </button>
            </div>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                const startsAt = buildUtcTimestamp(newWorkout.date, newWorkout.startTime);
                const endsAt = buildUtcTimestamp(newWorkout.date, newWorkout.endTime);

                if (!startsAt || !endsAt || endsAt <= startsAt) {
                  return;
                }

                void createWorkout({
                  className: newWorkout.className,
                  coachId: newWorkout.coachId,
                  startsAt,
                  endsAt,
                  capacity: newWorkout.capacity,
                  typeCode: newWorkout.typeCode,
                  intensityCode: newWorkout.intensityCode,
                }).then((success) => {
                  if (!success) {
                    return;
                  }

                  setIsAddModalOpen(false);
                  setNewWorkout({
                    className: '',
                    coachId: coaches[0]?.id ?? '',
                    date: new Date().toISOString().slice(0, 10),
                    startTime: '09:00',
                    endTime: '10:00',
                    capacity: 20,
                    typeCode: defaultWorkoutTypeCode,
                    intensityCode: defaultWorkoutIntensityCode,
                  });
                });
              }}
            >
              <input
                required
                value={newWorkout.className}
                onChange={(event) => setNewWorkout((current) => ({ ...current, className: event.target.value }))}
                placeholder="Назва"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <select
                value={newWorkout.coachId}
                onChange={(event) => setNewWorkout((current) => ({ ...current, coachId: event.target.value }))}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              >
                {coaches.map((coach) => (
                  <option key={coach.id} value={coach.id}>
                    {coach.name}
                  </option>
                ))}
              </select>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="date"
                  value={newWorkout.date}
                  onChange={(event) => setNewWorkout((current) => ({ ...current, date: event.target.value }))}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
                />
                <input
                  type="time"
                  value={newWorkout.startTime}
                  onChange={(event) => setNewWorkout((current) => ({ ...current, startTime: event.target.value }))}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
                />
                <input
                  type="time"
                  value={newWorkout.endTime}
                  onChange={(event) => setNewWorkout((current) => ({ ...current, endTime: event.target.value }))}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
                />
              </div>
              <input
                type="number"
                min={1}
                value={newWorkout.capacity}
                onChange={(event) => setNewWorkout((current) => ({ ...current, capacity: Number(event.target.value) }))}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={newWorkout.typeCode}
                  onChange={(event) => setNewWorkout((current) => ({ ...current, typeCode: event.target.value }))}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
                >
                  {activeWorkoutTypes.map((type) => (
                    <option key={type.code} value={type.code}>
                      {type.displayName}
                    </option>
                  ))}
                </select>
                <select
                  value={newWorkout.intensityCode}
                  onChange={(event) => setNewWorkout((current) => ({ ...current, intensityCode: event.target.value }))}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
                >
                  {activeWorkoutIntensities.map((intensity) => (
                    <option key={intensity.code} value={intensity.code}>
                      {intensity.displayName}
                    </option>
                  ))}
                </select>
              </div>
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
        open={Boolean(workoutPendingDelete)}
        title="Видалити тренування"
        message={
          workoutPendingDelete
            ? `Тренування ${workoutPendingDelete.className} буде видалене без можливості відновлення.`
            : ''
        }
        confirmLabel="Видалити"
        onCancel={() => setWorkoutPendingDelete(null)}
        onConfirm={() => {
          if (!workoutPendingDelete) {
            return;
          }

          void deleteWorkout(workoutPendingDelete.id).then((success) => {
            if (success) {
              setWorkoutPendingDelete(null);
            }
          });
        }}
      />

      <Outlet context={{ workouts, refreshWorkouts } satisfies ScheduleRouteContext} />
    </>
  );
}

export function WorkoutDetailRoute() {
  const athletes = useLoaderData() as WorkoutDetailData;
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { workouts, refreshWorkouts } = useOutletContext<ScheduleRouteContext>();
  const { addNotification } = useAppShell();
  const [athleteToAdd, setAthleteToAdd] = useState('');
  const [athletePendingRemoval, setAthletePendingRemoval] = useState<{ id: string; name: string } | null>(null);
  const selectedWorkout = workoutId ? workouts.find((workout) => workout.id === workoutId) ?? null : null;

  const closeModal = () => navigate(buildScheduleLocation(searchParams));

  if (!selectedWorkout) {
    return (
      <MissingEntityModal
        title="Тренування не знайдено"
        message="Цей запис більше не існує або URL некоректний."
        onClose={closeModal}
      />
    );
  }

  const addBooking = async () => {
    if (!athleteToAdd) {
      return;
    }

    try {
      await api.addWorkoutBooking(selectedWorkout.id, athleteToAdd);
      await refreshWorkouts();
      setAthleteToAdd('');
      addNotification('Запис на тренування успішно створено.', 'success');
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    }
  };

  const removeBooking = async (athleteId: string) => {
    try {
      await api.removeWorkoutBooking(selectedWorkout.id, athleteId);
      await refreshWorkouts();
      addNotification('Запис на тренування скасовано.', 'warning');
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    }
  };

  return (
    <Modal onClose={closeModal} label={selectedWorkout.className}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h3 className="text-3xl font-black uppercase tracking-tight text-white">{selectedWorkout.className}</h3>
            <p className="mt-2 text-sm font-bold uppercase tracking-widest text-zinc-400">
              {formatWorkoutWindow(selectedWorkout.startsAt, selectedWorkout.endsAt)} • {selectedWorkout.trainer}
            </p>
          </div>
          <button type="button" onClick={closeModal} aria-label="Закрити картку тренування" className="text-zinc-500 hover:text-white">
            <X size={24} />
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Записано</p>
            <p className="mt-2 font-mono text-3xl font-black text-white">
              {selectedWorkout.enrolledAthletes.length}
              <span className="text-lg text-zinc-500">/{selectedWorkout.capacity}</span>
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-zinc-500">Додати атлета</p>
            <div className="flex gap-2">
              <select
                value={athleteToAdd}
                onChange={(event) => setAthleteToAdd(event.target.value)}
                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-white"
              >
                <option value="">Оберіть атлета...</option>
                {athletes
                  .filter((athlete) => !selectedWorkout.enrolledAthletes.includes(athlete.id))
                  .map((athlete) => (
                    <option key={athlete.id} value={athlete.id}>
                      {athlete.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => void addBooking()}
                disabled={!athleteToAdd || selectedWorkout.enrolledAthletes.length >= selectedWorkout.capacity}
                aria-label="Додати атлета до тренування"
                className="rounded-lg bg-lime-400 px-3 py-2 text-zinc-950 disabled:opacity-50"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="mt-6 space-y-2">
          {selectedWorkout.enrolledAthletes.map((athleteId) => {
            const athlete = athletes.find((item) => item.id === athleteId);
            return (
              <div key={athleteId} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-xs font-black text-zinc-400">
                    {athlete ? getInitials(athlete.name) : '?'}
                  </div>
                  <span className="font-bold text-white">{athlete?.name ?? 'Невідомий атлет'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAthletePendingRemoval({ id: athleteId, name: athlete?.name ?? 'Невідомий атлет' })}
                  aria-label={`Скасувати запис атлета ${athlete?.name ?? 'Невідомий атлет'}`}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <XCircle size={18} />
                </button>
              </div>
            );
          })}
          {!selectedWorkout.enrolledAthletes.length && (
            <p className="py-6 text-center text-sm font-bold uppercase tracking-widest text-zinc-500">
              Ще немає записаних атлетів
            </p>
          )}
        </div>

        <ConfirmationDialog
          open={Boolean(athletePendingRemoval)}
          title="Скасувати запис"
          message={
            athletePendingRemoval
              ? `Запис атлета ${athletePendingRemoval.name} на це тренування буде скасовано.`
              : ''
          }
          confirmLabel="Скасувати запис"
          onCancel={() => setAthletePendingRemoval(null)}
          onConfirm={() => {
            if (!athletePendingRemoval) {
              return;
            }

            void removeBooking(athletePendingRemoval.id).then(() => {
              setAthletePendingRemoval(null);
            });
          }}
        />
      </div>
    </Modal>
  );
}
