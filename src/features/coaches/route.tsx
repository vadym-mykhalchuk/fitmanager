import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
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
  CoachEditorState,
  CoachScheduleEditor,
  ConfirmationDialog,
  Modal,
  MissingEntityModal,
  Panel,
  createCoachEditorState,
  createDefaultCoachScheduleSlot,
  createEmptyCoachPayload,
  cx,
  formatCoachSchedule,
  formatWorkoutWindow,
  getErrorMessage,
} from '../../app/shared';
import type { Coach, CoachPayload, CoachScheduleSlotPayload } from '../../../shared/types';
import type { CoachDetailLoaderData, CoachesLoaderData, CoachesRouteContext } from './loaders';
import { buildCoachesLocation } from './routing';

export function CoachesRoute() {
  const initialCoaches = useLoaderData() as CoachesLoaderData;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addNotification } = useAppShell();
  const [coaches, setCoaches] = useState(initialCoaches);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [coachPendingDelete, setCoachPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [newCoach, setNewCoach] = useState<CoachPayload>(createEmptyCoachPayload);

  useEffect(() => {
    setCoaches(initialCoaches);
  }, [initialCoaches]);

  const refreshCoaches = async (): Promise<Coach[] | null> => {
    try {
      const data = await api.getCoaches();
      setCoaches(data);
      return data;
    } catch (error) {
      addNotification(getErrorMessage(error), 'error');
      return null;
    }
  };

  const createCoach = async (payload: CoachPayload): Promise<boolean> => {
    try {
      await api.createCoach(payload);
      await refreshCoaches();
      addNotification(`Коуча ${payload.name} додано.`, 'success');
      return true;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return false;
    }
  };

  const deleteCoach = async (coachId: string): Promise<boolean> => {
    try {
      await api.deleteCoach(coachId);
      await refreshCoaches();
      addNotification('Коуча видалено.', 'success');
      return true;
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
      return false;
    }
  };

  const updateNewCoachSlot = (index: number, key: keyof CoachScheduleSlotPayload, value: string | number) =>
    setNewCoach((current) => ({
      ...current,
      scheduleSlots: current.scheduleSlots.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, [key]: value } : slot,
      ),
    }));

  const addNewCoachSlot = () =>
    setNewCoach((current) => ({ ...current, scheduleSlots: [...current.scheduleSlots, createDefaultCoachScheduleSlot()] }));

  const removeNewCoachSlot = (index: number) =>
    setNewCoach((current) => ({
      ...current,
      scheduleSlots: current.scheduleSlots.filter((_, slotIndex) => slotIndex !== index),
    }));

  return (
    <>
      <Panel
        title="Коучі"
        action={
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="rounded-xl bg-lime-400 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-zinc-950"
          >
            Додати коуча
          </button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {coaches.map((coach) => (
            <div key={coach.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-2xl font-black uppercase tracking-tight text-white">{coach.name}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-widest text-lime-400">{coach.specialty}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCoachPendingDelete({ id: coach.id, name: coach.name })}
                  aria-label={`Видалити коуча ${coach.name}`}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-widest text-zinc-400">
                {formatCoachSchedule(coach.scheduleSlots)}
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4 text-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Рейтинг</p>
                  <p className="mt-2 text-2xl font-black font-mono text-white">{coach.rating.toFixed(1)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Клієнти</p>
                  <p className="mt-2 text-2xl font-black font-mono text-white">{coach.uniqueClientsCount}</p>
                </div>
              </div>
              <button
                onClick={() => navigate(buildCoachesLocation(searchParams, coach.id))}
                className="mt-6 w-full rounded-xl border border-zinc-700 px-4 py-3 text-xs font-black uppercase tracking-widest text-white"
              >
                Профіль
              </button>
            </div>
          ))}
        </div>
        {!coaches.length && (
          <p className="pt-6 text-center text-sm font-bold uppercase tracking-widest text-zinc-500">Коучі відсутні</p>
        )}
      </Panel>

      {isAddModalOpen && (
        <Modal onClose={() => setIsAddModalOpen(false)} label="Новий коуч">
          <div className="w-full max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-black uppercase tracking-tight text-white">Новий Коуч</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Закрити форму нового коуча"
                className="text-zinc-500 hover:text-white"
              >
                <X size={22} />
              </button>
            </div>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void createCoach(newCoach).then((success) => {
                  if (!success) {
                    return;
                  }

                  setIsAddModalOpen(false);
                  setNewCoach(createEmptyCoachPayload());
                });
              }}
            >
              <input
                required
                value={newCoach.name}
                onChange={(event) => setNewCoach((current) => ({ ...current, name: event.target.value }))}
                placeholder="Ім'я та прізвище"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <input
                required
                value={newCoach.specialty}
                onChange={(event) => setNewCoach((current) => ({ ...current, specialty: event.target.value }))}
                placeholder="Спеціалізація"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <CoachScheduleEditor
                scheduleSlots={newCoach.scheduleSlots}
                onUpdateSlot={updateNewCoachSlot}
                onAddSlot={addNewCoachSlot}
                onRemoveSlot={removeNewCoachSlot}
              />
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
        open={Boolean(coachPendingDelete)}
        title="Видалити коуча"
        message={coachPendingDelete ? `Коуч ${coachPendingDelete.name} буде видалений без можливості відновлення.` : ''}
        confirmLabel="Видалити"
        onCancel={() => setCoachPendingDelete(null)}
        onConfirm={() => {
          if (!coachPendingDelete) {
            return;
          }

          void deleteCoach(coachPendingDelete.id).then((success) => {
            if (success) {
              setCoachPendingDelete(null);
            }
          });
        }}
      />

      <Outlet context={{ coaches, refreshCoaches } satisfies CoachesRouteContext} />
    </>
  );
}

export function CoachDetailRoute() {
  const workouts = useLoaderData() as CoachDetailLoaderData;
  const { coachId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { coaches, refreshCoaches } = useOutletContext<CoachesRouteContext>();
  const { addNotification } = useAppShell();
  const [isEditingCoach, setIsEditingCoach] = useState(false);
  const [isSavingCoach, setIsSavingCoach] = useState(false);
  const selectedCoach = coachId ? coaches.find((coach) => coach.id === coachId) ?? null : null;
  const [editingCoach, setEditingCoach] = useState<CoachEditorState>(createCoachEditorState(selectedCoach));

  useEffect(() => {
    setEditingCoach(createCoachEditorState(selectedCoach));
    setIsEditingCoach(false);
  }, [selectedCoach]);

  const closeModal = () => navigate(buildCoachesLocation(searchParams));

  if (!selectedCoach) {
    return (
      <MissingEntityModal
        title="Коуча не знайдено"
        message="Цей запис більше не існує або URL некоректний."
        onClose={closeModal}
      />
    );
  }

  const selectedCoachWorkouts = workouts.filter((workout) => workout.coachId === selectedCoach.id);

  const updateEditingCoachSlot = (index: number, key: keyof CoachScheduleSlotPayload, value: string | number) =>
    setEditingCoach((current) => ({
      ...current,
      scheduleSlots: current.scheduleSlots.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, [key]: value } : slot,
      ),
    }));

  const addEditingCoachSlot = () =>
    setEditingCoach((current) => ({
      ...current,
      scheduleSlots: [...current.scheduleSlots, createDefaultCoachScheduleSlot()],
    }));

  const removeEditingCoachSlot = (index: number) =>
    setEditingCoach((current) => ({
      ...current,
      scheduleSlots: current.scheduleSlots.filter((_, slotIndex) => slotIndex !== index),
    }));

  const saveCoach = async () => {
    setIsSavingCoach(true);

    try {
      const updated = await api.updateCoach(selectedCoach.id, editingCoach);
      await refreshCoaches();
      setEditingCoach(createCoachEditorState(updated));
      setIsEditingCoach(false);
      addNotification(`Профіль коуча ${updated.name} оновлено.`, 'success');
    } catch (error) {
      addNotification(getErrorMessage(error), error instanceof ApiError && error.status === 409 ? 'warning' : 'error');
    } finally {
      setIsSavingCoach(false);
    }
  };

  return (
    <Modal onClose={closeModal} label={selectedCoach.name}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-3xl font-black uppercase tracking-tight text-white">
              {isEditingCoach ? 'Редагування Коуча' : selectedCoach.name}
            </h3>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-lime-400">
              {isEditingCoach ? 'PATCH /api/coaches/:id' : selectedCoach.specialty}
            </p>
            {!isEditingCoach && (
              <p className="mt-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                {formatCoachSchedule(selectedCoach.scheduleSlots)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (isEditingCoach) {
                  setEditingCoach(createCoachEditorState(selectedCoach));
                  setIsEditingCoach(false);
                  return;
                }
                setEditingCoach(createCoachEditorState(selectedCoach));
                setIsEditingCoach(true);
              }}
              className={cx(
                'rounded-xl px-4 py-2 text-xs font-black uppercase tracking-widest',
                isEditingCoach ? 'border border-zinc-700 text-white' : 'bg-lime-400 text-zinc-950',
              )}
            >
              {isEditingCoach ? 'Скасувати' : 'Редагувати'}
            </button>
            <button type="button" onClick={closeModal} aria-label="Закрити картку коуча" className="text-zinc-500 hover:text-white">
              <X size={24} />
            </button>
          </div>
        </div>

        {isEditingCoach ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void saveCoach();
            }}
          >
            <div className="grid gap-4 md:grid-cols-[1fr_1fr_160px]">
              <input
                required
                value={editingCoach.name}
                onChange={(event) => setEditingCoach((current) => ({ ...current, name: event.target.value }))}
                placeholder="Ім'я та прізвище"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <input
                required
                value={editingCoach.specialty}
                onChange={(event) => setEditingCoach((current) => ({ ...current, specialty: event.target.value }))}
                placeholder="Спеціалізація"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
              />
              <input
                required
                type="number"
                min={0}
                max={5}
                step={0.1}
                value={editingCoach.rating}
                onChange={(event) => setEditingCoach((current) => ({ ...current, rating: Number(event.target.value) }))}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 font-mono text-white"
              />
            </div>
            <CoachScheduleEditor
              scheduleSlots={editingCoach.scheduleSlots}
              onUpdateSlot={updateEditingCoachSlot}
              onAddSlot={addEditingCoachSlot}
              onRemoveSlot={removeEditingCoachSlot}
            />
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingCoach(createCoachEditorState(selectedCoach));
                  setIsEditingCoach(false);
                }}
                className="flex-1 rounded-xl border border-zinc-700 px-4 py-3 text-xs font-black uppercase tracking-widest text-white"
              >
                Відмінити зміни
              </button>
              <button
                type="submit"
                disabled={isSavingCoach}
                className="flex-1 rounded-xl bg-lime-400 px-4 py-3 text-xs font-black uppercase tracking-widest text-zinc-950 disabled:opacity-50"
              >
                {isSavingCoach ? 'Зберігаю...' : 'Зберегти PATCH'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Рейтинг</p>
                <p className="mt-2 text-3xl font-black font-mono text-white">{selectedCoach.rating.toFixed(1)}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Клієнти</p>
                <p className="mt-2 text-3xl font-black font-mono text-white">{selectedCoach.uniqueClientsCount}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Тренувань</p>
                <p className="mt-2 text-3xl font-black font-mono text-white">{selectedCoachWorkouts.length}</p>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              {selectedCoachWorkouts.map((workout) => (
                <div key={workout.id} className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold uppercase tracking-tight text-white">{workout.className}</p>
                      <p className="text-xs font-mono text-zinc-500">{formatWorkoutWindow(workout.startsAt, workout.endsAt)}</p>
                    </div>
                    <span className="font-black font-mono text-lime-400">
                      {workout.enrolledAthletes.length}/{workout.capacity}
                    </span>
                  </div>
                </div>
              ))}
              {!selectedCoachWorkouts.length && (
                <p className="py-4 text-center text-sm font-bold uppercase tracking-widest text-zinc-500">
                  У коуча ще немає тренувань
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
