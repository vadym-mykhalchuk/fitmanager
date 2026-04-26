import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useLoaderData } from 'react-router-dom';
import { SIMPLE_EMAIL_PATTERN } from '../../../shared/constants';
import { api, ApiError } from '../../api';
import { useAppShell } from '../../app/root';
import {
  Panel,
  cx,
  exportToCsv,
  formatCurrency,
  getErrorMessage,
  getSubscriptionStatus,
} from '../../app/shared';
import type { SettingsData, SettingsPayload } from '../../../shared/types';
import { settingsLoader } from './loader';

type LoaderData = Awaited<ReturnType<typeof settingsLoader>>;

export function SettingsRoute() {
  const { athletes, coaches, payments } = useLoaderData() as LoaderData;
  const { settings, addNotification, setSettingsData } = useAppShell();
  const [clubName, setClubName] = useState(settings.clubName);
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [address, setAddress] = useState(settings.address);
  const [expirationThreshold, setExpirationThreshold] = useState(settings.expirationThreshold);
  const [currentPlan, setCurrentPlan] = useState(settings.currentPlan);

  useEffect(() => {
    setClubName(settings.clubName);
    setContactEmail(settings.contactEmail);
    setAddress(settings.address);
    setExpirationThreshold(settings.expirationThreshold);
    setCurrentPlan(settings.currentPlan);
  }, [settings]);

  const expiringAthletes = athletes.filter(
    (athlete) =>
      getSubscriptionStatus(athlete.currentSubscriptionEndDate, expirationThreshold).isExpiring,
  );
  const totalRevenueCents = payments.reduce((sum, payment) => sum + payment.amountCents, 0);
  const normalizedClubName = clubName.trim();
  const normalizedContactEmail = contactEmail.trim();
  const normalizedAddress = address.trim();
  const normalizedCurrentPlan = currentPlan.trim();
  const clubNameError = !normalizedClubName ? 'Назва клубу не може бути порожньою.' : null;
  const contactEmailError = !normalizedContactEmail
    ? 'Контактний email є обов’язковим.'
    : !SIMPLE_EMAIL_PATTERN.test(normalizedContactEmail)
      ? 'Вкажи коректний email у форматі name@example.com.'
      : null;
  const addressError = !normalizedAddress ? 'Адреса не може бути порожньою.' : null;
  const generalSettingsError = clubNameError ?? contactEmailError ?? addressError;
  const thresholdError =
    !Number.isInteger(expirationThreshold) || expirationThreshold <= 0
      ? 'Поріг нагадування має бути цілим числом більше нуля.'
      : null;
  const planError = !normalizedCurrentPlan ? 'Системний план не може бути порожнім.' : null;

  const updateSettings = async (payload: SettingsPayload): Promise<SettingsData | null> => {
    try {
      const updated = await api.updateSettings(payload);
      setSettingsData(updated);
      addNotification('Налаштування синхронізовано з базою.', 'success');
      return updated;
    } catch (error) {
      addNotification(
        getErrorMessage(error),
        error instanceof ApiError && error.status === 409 ? 'warning' : 'error',
      );
      return null;
    }
  };

  return (
    <div className="space-y-6">
      <Panel title="Загальні параметри клубу">
        <div className="grid gap-4 md:grid-cols-2">
          <input
            value={clubName}
            onChange={(event) => setClubName(event.target.value)}
            placeholder="Назва клубу"
            aria-invalid={Boolean(clubNameError)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
          />
          <input
            value={contactEmail}
            onChange={(event) => setContactEmail(event.target.value)}
            placeholder="Email"
            aria-invalid={Boolean(contactEmailError)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
          />
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Адреса"
            aria-invalid={Boolean(addressError)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white md:col-span-2"
          />
        </div>
        {generalSettingsError && (
          <p role="alert" className="mt-4 text-sm font-bold text-yellow-400">
            {generalSettingsError}
          </p>
        )}
        <button
          onClick={() =>
            void updateSettings({
              clubName: normalizedClubName,
              contactEmail: normalizedContactEmail,
              address: normalizedAddress,
            })
          }
          disabled={Boolean(generalSettingsError)}
          aria-disabled={Boolean(generalSettingsError)}
          className="mt-4 rounded-xl bg-lime-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
        >
          Зберегти загальні зміни
        </button>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Panel title="Моніторинг абонементів">
          <div className="max-w-xs">
            <input
              type="number"
              min={1}
              value={expirationThreshold}
              onChange={(event) => setExpirationThreshold(Number(event.target.value))}
              aria-invalid={Boolean(thresholdError)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 font-mono text-white"
            />
          </div>
          {thresholdError && (
            <p role="alert" className="mt-4 text-sm font-bold text-yellow-400">
              {thresholdError}
            </p>
          )}
          <button
            onClick={() => void updateSettings({ expirationThreshold })}
            disabled={Boolean(thresholdError)}
            aria-disabled={Boolean(thresholdError)}
            className="mt-4 rounded-xl bg-lime-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
          >
            Зберегти поріг
          </button>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Атлетів</p>
              <p className="mt-2 text-3xl font-black font-mono text-white">{athletes.length}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Коучів</p>
              <p className="mt-2 text-3xl font-black font-mono text-white">{coaches.length}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Платежів</p>
              <p className="mt-2 text-3xl font-black font-mono text-white">{payments.length}</p>
            </div>
          </div>
          <div className="mt-6 space-y-2">
            {expiringAthletes.map((athlete) => (
              <div
                key={athlete.id}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3"
              >
                <div>
                  <p className="font-bold uppercase tracking-tight text-white">{athlete.name}</p>
                  <p className="text-xs font-mono text-zinc-500">
                    {athlete.currentSubscriptionEndDate ?? '---'}
                  </p>
                </div>
                <span
                  className={cx(
                    'text-xs font-black uppercase tracking-widest',
                    getSubscriptionStatus(athlete.currentSubscriptionEndDate, expirationThreshold)
                      .color,
                  )}
                >
                  {
                    getSubscriptionStatus(athlete.currentSubscriptionEndDate, expirationThreshold)
                      .label
                  }
                </span>
              </div>
            ))}
            {!expiringAthletes.length && (
              <p className="py-4 text-sm font-bold uppercase tracking-widest text-zinc-500">
                Немає критичних абонементів
              </p>
            )}
          </div>
        </Panel>

        <Panel title="Системний план і дані">
          <p className="text-sm text-zinc-400">
            Це службове налаштування застосунку. Бізнес-тарифи атлетів зберігаються окремо в
            `membership_plans`.
          </p>
          <div className="mt-4 grid gap-3">
            {['BASIC', 'PRO', 'ENTERPRISE'].map((plan) => (
              <button
                key={plan}
                onClick={() => setCurrentPlan(plan)}
                className={cx(
                  'rounded-xl border px-4 py-3 text-left text-xs font-black uppercase tracking-widest',
                  currentPlan === plan
                    ? 'border-lime-400 bg-lime-400 text-zinc-950'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300',
                )}
              >
                {plan}
              </button>
            ))}
          </div>
          <button
            onClick={() => void updateSettings({ currentPlan: normalizedCurrentPlan })}
            disabled={Boolean(planError)}
            aria-disabled={Boolean(planError)}
            className="mt-4 w-full rounded-xl bg-lime-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
          >
            Зберегти план
          </button>
          {planError && (
            <p role="alert" className="mt-4 text-sm font-bold text-yellow-400">
              {planError}
            </p>
          )}
          <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">
              Сумарний дохід у БД
            </p>
            <p className="mt-2 text-3xl font-black font-mono text-lime-400">
              {formatCurrency(totalRevenueCents)}
            </p>
          </div>
          <div className="mt-6 space-y-3">
            <button
              onClick={() => exportToCsv(athletes, 'athletes')}
              className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white"
            >
              Атлети <Download size={14} className="text-zinc-500" />
            </button>
            <button
              onClick={() => exportToCsv(coaches, 'coaches')}
              className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white"
            >
              Коучі <Download size={14} className="text-zinc-500" />
            </button>
            <button
              onClick={() => exportToCsv(payments, 'payments')}
              className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white"
            >
              Оплати <Download size={14} className="text-zinc-500" />
            </button>
          </div>
          <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
            У production-режимі застосунок працює як локальна single-admin система: React/Vite
            інтерфейс, Express API та SQLite без зовнішніх хмарних сервісів.
          </div>
        </Panel>
      </div>
    </div>
  );
}
