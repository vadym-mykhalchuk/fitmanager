import 'dotenv/config';
import { db, getDatabasePath, runInTransaction } from './db.js';

type PlanCode = 'BASIC' | 'PRO' | 'VIP';
type AthleteStatusCode = 'active' | 'inactive';
type SubscriptionStatusCode = 'active' | 'expired' | 'cancelled';
type BookingStatusCode = 'booked' | 'completed' | 'cancelled';
type PaymentTypeCode = 'new_membership' | 'renewal';
type WorkoutTypeCode = 'strength' | 'cardio';
type WorkoutIntensityCode = 'high' | 'medium' | 'low';
type SlotKind = 'morning' | 'evening';

type AthleteSeed = {
  id: number;
  name: string;
  statusCode: AthleteStatusCode;
  joinDate: string;
};

type CoachSeed = {
  id: number;
  name: string;
  specialty: string;
  rating: number;
  workingDays: number[];
  morningWindow: [string, string];
  eveningWindow: [string, string];
  primaryType: WorkoutTypeCode;
  secondaryType: WorkoutTypeCode;
  intensities: WorkoutIntensityCode[];
  classes: Record<WorkoutTypeCode, string[]>;
};

type SubscriptionSeed = {
  athleteId: number;
  planCode: PlanCode;
  startDate: string;
  endDate: string;
  statusCode: SubscriptionStatusCode;
  createdAt: string;
  paymentTypeCode: PaymentTypeCode;
  amountCents: number;
  paidAt: string;
};

type WorkoutSeed = {
  id: number;
  className: string;
  coachId: number;
  startsAt: string;
  endsAt: string;
  capacity: number;
  typeCode: WorkoutTypeCode;
  intensityCode: WorkoutIntensityCode;
  isPast: boolean;
};

type BookingSeed = {
  athleteId: number;
  workoutId: number;
  statusCode: BookingStatusCode;
  bookedAt: string;
  reminderMethodCode: string | null;
  reminderOffsetCode: string | null;
};

type VisitSeed = {
  athleteId: number;
  workoutId: number | null;
  visitedAt: string;
};

type AvailabilityWindow = {
  startDate: string;
  endDate: string;
};

type LookupSummary = {
  planPrices: Record<PlanCode, number>;
  reminderMethodCodes: string[];
  reminderOffsetCodes: string[];
};

const DEMO_SEED = 20260410;
const REFERENCE_DATE = '2026-04-10';
const REFERENCE_TIMESTAMP = '2026-04-10T12:00:00Z';
const WORKOUT_RANGE_START = '2026-03-21';
const WORKOUT_RANGE_END = '2026-04-17';
const TOTAL_ATHLETES = 50;
const ACTIVE_ATHLETES = 44;
const EXPIRING_ACTIVE_ATHLETES = 6;
const PLAN_DISTRIBUTION: Record<PlanCode, number> = {
  PRO: 22,
  BASIC: 13,
  VIP: 9,
};

const anchorAthletes: Array<{ id: number; name: string; joinDate: string }> = [
  { id: 1, name: 'Олександр Коваленко', joinDate: '2023-01-15' },
  { id: 2, name: 'Марія Ткаченко', joinDate: '2023-03-22' },
  { id: 3, name: 'Іван Петренко', joinDate: '2022-11-05' },
  { id: 4, name: 'Анна Шевченко', joinDate: '2024-01-10' },
  { id: 5, name: 'Дмитро Бойко', joinDate: '2023-08-17' },
];

const coachSeeds: CoachSeed[] = [
  {
    id: 1,
    name: 'Максим В.',
    specialty: 'КРОСФІТ / ВАЖКА АТЛЕТИКА',
    rating: 4.9,
    workingDays: [1, 3, 5, 6],
    morningWindow: ['07:00', '12:00'],
    eveningWindow: ['17:00', '21:00'],
    primaryType: 'strength',
    secondaryType: 'cardio',
    intensities: ['high', 'medium', 'high'],
    classes: {
      strength: ['Хардкор кросфіт', 'Олімпійська база', 'Силовий темп', 'Штанга і техніка'],
      cardio: ['Меткон старт', 'Cross burn', 'Функціональний пульс', 'Cardio challenge'],
    },
  },
  {
    id: 2,
    name: 'Олена К.',
    specialty: 'ФУНКЦІОНАЛ / СТРЕТЧИНГ',
    rating: 4.8,
    workingDays: [2, 4, 6, 7],
    morningWindow: ['08:00', '12:30'],
    eveningWindow: ['16:30', '20:30'],
    primaryType: 'cardio',
    secondaryType: 'strength',
    intensities: ['medium', 'low', 'medium'],
    classes: {
      strength: ['Core control', 'Стабільність і сила', 'TRX balance', 'Міцний корпус'],
      cardio: ['Функціональний баланс', 'Стретчинг flow', 'Йога відновлення', 'Гнучкість і дихання'],
    },
  },
  {
    id: 3,
    name: 'Андрій М.',
    specialty: 'САЙКЛІНГ / КАРДІО',
    rating: 4.7,
    workingDays: [1, 2, 3, 4],
    morningWindow: ['06:30', '11:30'],
    eveningWindow: ['18:00', '21:30'],
    primaryType: 'cardio',
    secondaryType: 'strength',
    intensities: ['high', 'medium', 'high'],
    classes: {
      strength: ['Силова база', 'Leg power', 'Тяга і темп', 'Сила ніг'],
      cardio: ['Сайклінг sprint', 'Cardio rush', 'Інтервальний bike', 'Кардіо потік'],
    },
  },
  {
    id: 4,
    name: 'Юлія С.',
    specialty: 'PILATES / МОБІЛЬНІСТЬ',
    rating: 4.95,
    workingDays: [3, 5, 6, 7],
    morningWindow: ['07:30', '12:30'],
    eveningWindow: ['17:30', '21:00'],
    primaryType: 'cardio',
    secondaryType: 'strength',
    intensities: ['low', 'medium', 'low'],
    classes: {
      strength: ['Міцний центр', 'Контроль корпусу', 'Сила без ривків', 'Плавна стабілізація'],
      cardio: ['Pilates control', 'Мобільність + core', 'Ранкове відновлення', 'Баланс і гнучкість'],
    },
  },
  {
    id: 5,
    name: 'Тарас Л.',
    specialty: 'БОКС / ФУНКЦІОНАЛ',
    rating: 4.85,
    workingDays: [1, 4, 5, 7],
    morningWindow: ['08:30', '13:00'],
    eveningWindow: ['17:00', '21:00'],
    primaryType: 'strength',
    secondaryType: 'cardio',
    intensities: ['high', 'medium', 'high'],
    classes: {
      strength: ['Boxing circuit', 'Функціональний драйв', 'Ударна витривалість', 'Сила і координація'],
      cardio: ['Move & burn', 'Кардіо ринг', 'Швидкість і ритм', 'Burn round'],
    },
  },
  {
    id: 6,
    name: 'Ірина Д.',
    specialty: 'СИЛОВИЙ ФІТНЕС / TRX',
    rating: 4.88,
    workingDays: [2, 3, 4, 6],
    morningWindow: ['07:00', '11:00'],
    eveningWindow: ['16:00', '20:00'],
    primaryType: 'strength',
    secondaryType: 'cardio',
    intensities: ['medium', 'medium', 'high'],
    classes: {
      strength: ['TRX витривалість', 'Силова база', 'Strong body', 'Корпус і тяга'],
      cardio: ['Метаболічний tone', 'TRX pulse', 'Кардіо контроль', 'Energy set'],
    },
  },
  {
    id: 7,
    name: 'Роман Ч.',
    specialty: 'HIIT / ВИТРИВАЛІСТЬ',
    rating: 4.82,
    workingDays: [1, 2, 5, 7],
    morningWindow: ['09:00', '13:00'],
    eveningWindow: ['18:00', '22:00'],
    primaryType: 'cardio',
    secondaryType: 'strength',
    intensities: ['high', 'high', 'medium'],
    classes: {
      strength: ['Endurance lab', 'Силова витривалість', 'Міцний фініш', 'Power circuit'],
      cardio: ['HIIT pulse', 'Burn session', 'Швидкий темп', 'Пульс максимум'],
    },
  },
];

const extraAthleteFirstNames = [
  'Софія', 'Максим', 'Поліна', 'Артем', 'Вікторія', 'Назар', 'Катерина', 'Богдан', 'Дарина', 'Тимур',
  'Оксана', 'Єгор', 'Аліна', 'Владислав', 'Юлія', 'Ростислав', 'Мілана', 'Павло', 'Ірина', 'Остап',
  'Злата', 'Сергій', 'Олена', 'Ярослав', 'Вероніка', 'Роман', 'Тетяна', 'Данило', 'Ангеліна', 'Лев',
  'Уляна', 'Михайло', 'Христина', 'Кирило', 'Наталія', 'Степан', 'Лілія', 'Андрій', 'Марта', 'Олексій',
];

const extraAthleteLastNames = [
  'Мельник', 'Бондар', 'Іванчук', 'Кравець', 'Савчук', 'Литвин', 'Козак', 'Романюк', 'Гнатюк', 'Данилюк',
  'Паламарчук', 'Климчук', 'Олійник', 'Войтенко', 'Білик', 'Семенюк', 'Мазур', 'Власюк', 'Чорний', 'Турчин',
  'Руденко', 'Сорока', 'Білоус', 'Федоренко', 'Нікітюк', 'Яценко', 'Баранов', 'Кушнір', 'Дяченко', 'Терещук',
  'Пастух', 'Колесник', 'Гордієнко', 'Капустін', 'Слободян', 'Тимошенко', 'Приходько', 'Карпенко', 'Ярош', 'Пилипчук',
];

class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let value = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  pick<T>(items: T[]): T {
    return items[this.int(0, items.length - 1)];
  }

  shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapIndex = this.int(0, index);
      const current = copy[index];
      copy[index] = copy[swapIndex];
      copy[swapIndex] = current;
    }
    return copy;
  }
}

const rng = new SeededRandom(DEMO_SEED);

const parseDate = (value: string): Date => new Date(`${value}T00:00:00Z`);
const isoDate = (date: Date): string => date.toISOString().slice(0, 10);

const addDays = (value: string, days: number): string => {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
};

const addMonths = (value: string, months: number): string => {
  const date = parseDate(value);
  date.setUTCMonth(date.getUTCMonth() + months);
  return isoDate(date);
};

const getDatesInRange = (startDate: string, endDate: string): string[] => {
  const dates: string[] = [];
  const current = parseDate(startDate);
  const end = parseDate(endDate);

  while (current <= end) {
    dates.push(isoDate(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
};

const toAppDayOfWeek = (value: string): number => {
  const day = parseDate(value).getUTCDay();
  return day === 0 ? 7 : day;
};

const timeToMinutes = (value: string): number => {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (value: number): string => {
  const hours = Math.floor(value / 60).toString().padStart(2, '0');
  const minutes = (value % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

const dateTime = (date: string, time: string): string => `${date}T${time}:00Z`;

const expectLookupRow = <T>(value: T | undefined, message: string): T => {
  if (value === undefined) {
    throw new Error(message);
  }
  return value;
};

const chooseFromWeighted = <T>(items: T[], fallback: T): T => (items.length ? rng.pick(items) : fallback);

const readLookupSummary = (): LookupSummary => {
  const planRows = db
    .prepare(`
      SELECT code, monthly_price_cents AS monthlyPriceCents
      FROM membership_plans
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string; monthlyPriceCents: number }>;

  const paymentTypeRows = db
    .prepare(`
      SELECT code
      FROM payment_types
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string }>;

  const bookingStatusRows = db
    .prepare(`
      SELECT code
      FROM booking_statuses
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string }>;

  const subscriptionStatusRows = db
    .prepare(`
      SELECT code
      FROM subscription_statuses
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string }>;

  const athleteStatusRows = db
    .prepare(`
      SELECT code
      FROM athlete_statuses
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string }>;

  const workoutTypeRows = db
    .prepare(`
      SELECT code
      FROM workout_types
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string }>;

  const intensityRows = db
    .prepare(`
      SELECT code
      FROM workout_intensities
      WHERE is_active = 1
    `)
    .all() as Array<{ code: string }>;

  const reminderMethodRows = db
    .prepare(`
      SELECT code
      FROM reminder_methods
      WHERE is_active = 1
      ORDER BY sort_order, code
    `)
    .all() as Array<{ code: string }>;

  const reminderOffsetRows = db
    .prepare(`
      SELECT code
      FROM reminder_offsets
      WHERE is_active = 1
      ORDER BY sort_order, code
    `)
    .all() as Array<{ code: string }>;

  const requiredCodes = ['BASIC', 'PRO', 'VIP', 'new_membership', 'renewal', 'booked', 'completed', 'cancelled', 'active', 'inactive', 'strength', 'cardio', 'high', 'medium', 'low'];
  const availableCodes = new Set([
    ...planRows.map((row) => row.code),
    ...paymentTypeRows.map((row) => row.code),
    ...bookingStatusRows.map((row) => row.code),
    ...subscriptionStatusRows.map((row) => row.code),
    ...athleteStatusRows.map((row) => row.code),
    ...workoutTypeRows.map((row) => row.code),
    ...intensityRows.map((row) => row.code),
  ]);

  for (const code of requiredCodes) {
    if (!availableCodes.has(code)) {
      throw new Error(`Demo seeder requires lookup code "${code}" to exist.`);
    }
  }

  return {
    planPrices: {
      BASIC: expectLookupRow(planRows.find((row) => row.code === 'BASIC'), 'Missing BASIC plan.').monthlyPriceCents,
      PRO: expectLookupRow(planRows.find((row) => row.code === 'PRO'), 'Missing PRO plan.').monthlyPriceCents,
      VIP: expectLookupRow(planRows.find((row) => row.code === 'VIP'), 'Missing VIP plan.').monthlyPriceCents,
    },
    reminderMethodCodes: reminderMethodRows.map((row) => row.code),
    reminderOffsetCodes: reminderOffsetRows.map((row) => row.code),
  };
};

const generateAthleteNames = (): string[] => {
  const used = new Set(anchorAthletes.map((athlete) => athlete.name));
  const names: string[] = [];

  for (const firstName of extraAthleteFirstNames) {
    for (const lastName of extraAthleteLastNames) {
      const fullName = `${firstName} ${lastName}`;
      if (!used.has(fullName)) {
        used.add(fullName);
        names.push(fullName);
      }
    }
  }

  return rng.shuffle(names).slice(0, TOTAL_ATHLETES - anchorAthletes.length);
};

const buildAthleteSeeds = (): AthleteSeed[] => {
  const extraNames = generateAthleteNames();
  const athletes: AthleteSeed[] = anchorAthletes.map((athlete) => ({
    id: athlete.id,
    name: athlete.name,
    statusCode: 'active',
    joinDate: athlete.joinDate,
  }));

  for (let index = 0; index < extraNames.length; index += 1) {
    const athleteId = anchorAthletes.length + index + 1;
    athletes.push({
      id: athleteId,
      name: extraNames[index],
      statusCode: athleteId <= ACTIVE_ATHLETES ? 'active' : 'inactive',
      joinDate: '2024-01-01',
    });
  }

  return athletes;
};

const buildSubscriptionCounts = (athleteIds: number[]): Map<number, number> => {
  const shuffled = rng.shuffle(athleteIds);
  const result = new Map<number, number>();

  shuffled.slice(0, 25).forEach((athleteId) => result.set(athleteId, 1));
  shuffled.slice(25, 45).forEach((athleteId) => result.set(athleteId, 2));
  shuffled.slice(45).forEach((athleteId) => result.set(athleteId, 3));

  return result;
};

const buildLatestPlans = (activeIds: number[]): Map<number, PlanCode> => {
  const shuffled = rng.shuffle(activeIds);
  const result = new Map<number, PlanCode>();
  let cursor = 0;

  (Object.entries(PLAN_DISTRIBUTION) as Array<[PlanCode, number]>).forEach(([planCode, total]) => {
    shuffled.slice(cursor, cursor + total).forEach((athleteId) => result.set(athleteId, planCode));
    cursor += total;
  });

  return result;
};

const buildLatestSubscription = (
  athleteId: number,
  isActiveAthlete: boolean,
  isExpiringAthlete: boolean,
  latestPlanCode: PlanCode,
): Omit<SubscriptionSeed, 'paymentTypeCode' | 'amountCents' | 'paidAt'> & { months: number } => {
  if (isActiveAthlete && isExpiringAthlete) {
    const endDate = addDays(REFERENCE_DATE, rng.int(0, 7));
    const months = 1;
    const startDate = addMonths(endDate, -months);
    return {
      athleteId,
      planCode: latestPlanCode,
      startDate,
      endDate,
      statusCode: 'active',
      createdAt: dateTime(startDate, `${String(rng.int(8, 11)).padStart(2, '0')}:${String(rng.int(0, 1) * 30).padStart(2, '0')}`),
      months,
    };
  }

  if (isActiveAthlete) {
    const aprilHeavy = athleteId % 3 === 0 || athleteId % 5 === 0;
    const months = aprilHeavy ? rng.pick([1, 2, 3]) : rng.pick([2, 3, 3, 4]);
    const startDate = aprilHeavy
      ? `2026-04-${String(rng.int(1, 10)).padStart(2, '0')}`
      : rng.chance(0.7)
        ? `2026-03-${String(rng.int(1, 31)).padStart(2, '0')}`
        : `2026-02-${String(rng.int(10, 28)).padStart(2, '0')}`;
    return {
      athleteId,
      planCode: latestPlanCode,
      startDate,
      endDate: addMonths(startDate, months),
      statusCode: 'active',
      createdAt: dateTime(startDate, `${String(rng.int(8, 12)).padStart(2, '0')}:${String(rng.int(0, 1) * 30).padStart(2, '0')}`),
      months,
    };
  }

  const endDate = athleteId % 2 === 0
    ? `2026-04-${String(rng.int(3, 9)).padStart(2, '0')}`
    : `2026-03-${String(rng.int(12, 30)).padStart(2, '0')}`;
  const months = rng.pick([1, 1, 2]);
  const startDate = addMonths(endDate, -months);
  return {
    athleteId,
    planCode: latestPlanCode,
    startDate,
    endDate,
    statusCode: athleteId % 3 === 0 ? 'cancelled' : 'expired',
    createdAt: dateTime(startDate, `${String(rng.int(8, 11)).padStart(2, '0')}:${String(rng.int(0, 1) * 30).padStart(2, '0')}`),
    months,
  };
};

const planCodes: PlanCode[] = ['BASIC', 'PRO', 'VIP'];

const buildSubscriptionSeeds = (
  athletes: AthleteSeed[],
  lookupSummary: LookupSummary,
): { subscriptions: SubscriptionSeed[]; accessWindows: Map<number, AvailabilityWindow[]>; athleteJoinDates: Map<number, string> } => {
  const athleteIds = athletes.map((athlete) => athlete.id);
  const counts = buildSubscriptionCounts(athleteIds);
  const activeIds = athletes.filter((athlete) => athlete.statusCode === 'active').map((athlete) => athlete.id);
  const latestPlans = buildLatestPlans(activeIds);
  const expiringIds = new Set(rng.shuffle(activeIds).slice(0, EXPIRING_ACTIVE_ATHLETES));
  const subscriptions: SubscriptionSeed[] = [];
  const accessWindows = new Map<number, AvailabilityWindow[]>();
  const athleteJoinDates = new Map<number, string>();

  for (const athlete of athletes) {
    const subscriptionCount = counts.get(athlete.id) ?? 1;
    const latestPlanCode = latestPlans.get(athlete.id) ?? rng.pick(planCodes);
    const latest = buildLatestSubscription(
      athlete.id,
      athlete.statusCode === 'active',
      expiringIds.has(athlete.id),
      latestPlanCode,
    );

    const chain: Array<Omit<SubscriptionSeed, 'paymentTypeCode' | 'amountCents' | 'paidAt'> & { months: number }> = [latest];

    while (chain.length < subscriptionCount) {
      const nextSubscription = chain[0];
      const months = rng.pick([1, 2, 3]);
      const gapDays = rng.int(7, 28);
      const endDate = addDays(nextSubscription.startDate, -gapDays);
      const startDate = addMonths(endDate, -months);
      chain.unshift({
        athleteId: athlete.id,
        planCode: rng.pick(planCodes),
        startDate,
        endDate,
        statusCode: rng.chance(0.22) ? 'cancelled' : 'expired',
        createdAt: dateTime(startDate, `${String(rng.int(8, 11)).padStart(2, '0')}:${String(rng.int(0, 1) * 30).padStart(2, '0')}`),
        months,
      });
    }

    const joinDate = anchorAthletes.find((item) => item.id === athlete.id)?.joinDate ?? chain[0].startDate;
    athleteJoinDates.set(athlete.id, joinDate);
    accessWindows.set(
      athlete.id,
      chain.map((item) => ({
        startDate: item.startDate,
        endDate: item.endDate,
      })),
    );

    chain.forEach((item, index) => {
      subscriptions.push({
        athleteId: athlete.id,
        planCode: item.planCode,
        startDate: item.startDate,
        endDate: item.endDate,
        statusCode: item.statusCode,
        createdAt: item.createdAt,
        paymentTypeCode: index === 0 ? 'new_membership' : 'renewal',
        amountCents: lookupSummary.planPrices[item.planCode] * item.months,
        paidAt: item.createdAt,
      });
    });
  }

  return { subscriptions, accessWindows, athleteJoinDates };
};

const updateAthleteJoinDates = (athletes: AthleteSeed[], athleteJoinDates: Map<number, string>): AthleteSeed[] =>
  athletes.map((athlete) => ({
    ...athlete,
    joinDate: athleteJoinDates.get(athlete.id) ?? athlete.joinDate,
  }));

const getCoachSlots = (): Map<number, Map<number, { morning: [string, string]; evening: [string, string] }>> => {
  const schedule = new Map<number, Map<number, { morning: [string, string]; evening: [string, string] }>>();

  for (const coach of coachSeeds) {
    const dayMap = new Map<number, { morning: [string, string]; evening: [string, string] }>();
    for (const dayOfWeek of coach.workingDays) {
      dayMap.set(dayOfWeek, {
        morning: coach.morningWindow,
        evening: coach.eveningWindow,
      });
    }
    schedule.set(coach.id, dayMap);
  }

  return schedule;
};

const buildWorkoutStartTime = (slot: [string, string], slotKind: SlotKind): string => {
  const slotStart = timeToMinutes(slot[0]);
  const slotEnd = timeToMinutes(slot[1]);
  const candidateOffsets = slotKind === 'morning' ? [30, 75, 120, 165] : [30, 90, 135];
  const duration = rng.pick([55, 60, 60, 70]);
  const validOffsets = candidateOffsets.filter((offset) => slotStart + offset + duration <= slotEnd);
  const startMinute = slotStart + chooseFromWeighted(validOffsets, 30);
  return minutesToTime(startMinute);
};

const buildWorkoutSeeds = (): WorkoutSeed[] => {
  const coachScheduleMap = getCoachSlots();
  const workouts: WorkoutSeed[] = [];
  let workoutId = 1;

  for (const date of getDatesInRange(WORKOUT_RANGE_START, WORKOUT_RANGE_END)) {
    const dayOfWeek = toAppDayOfWeek(date);
    const availableCoaches = rng.shuffle(coachSeeds.filter((coach) => coach.workingDays.includes(dayOfWeek)));
    const isWeekend = dayOfWeek >= 6;
    const selectedCoaches = isWeekend ? availableCoaches.slice(0, 2) : availableCoaches.slice(0, 4);

    selectedCoaches.forEach((coach, index) => {
      const slotKind: SlotKind = isWeekend ? (index === 0 ? 'morning' : 'evening') : index < 2 ? 'morning' : 'evening';
      const slot = expectLookupRow(coachScheduleMap.get(coach.id)?.get(dayOfWeek), `Missing schedule for coach ${coach.id}.`)[slotKind];
      const startTime = buildWorkoutStartTime(slot, slotKind);
      const durationMinutes = rng.pick([55, 60, 65, 70]);
      const endTime = minutesToTime(timeToMinutes(startTime) + durationMinutes);
      const startsAt = dateTime(date, startTime);
      const endsAt = dateTime(date, endTime);
      const typeCode = rng.chance(0.72) ? coach.primaryType : coach.secondaryType;
      const intensityCode = rng.pick(coach.intensities);

      workouts.push({
        id: workoutId,
        className: rng.pick(coach.classes[typeCode]),
        coachId: coach.id,
        startsAt,
        endsAt,
        capacity: rng.int(10, 24),
        typeCode,
        intensityCode,
        isPast: endsAt <= REFERENCE_TIMESTAMP,
      });
      workoutId += 1;
    });
  }

  return workouts.sort((left, right) => left.startsAt.localeCompare(right.startsAt) || left.id - right.id);
};

const overlaps = (leftStart: string, leftEnd: string, rightStart: string, rightEnd: string): boolean =>
  leftStart < rightEnd && rightStart < leftEnd;

const athleteHasAccessOnDate = (accessWindows: Map<number, AvailabilityWindow[]>, athleteId: number, date: string): boolean =>
  (accessWindows.get(athleteId) ?? []).some((window) => window.startDate <= date && window.endDate >= date);

const buildBookingAndVisitSeeds = (
  athletes: AthleteSeed[],
  workouts: WorkoutSeed[],
  accessWindows: Map<number, AvailabilityWindow[]>,
  lookupSummary: LookupSummary,
): { bookings: BookingSeed[]; visits: VisitSeed[] } => {
  const athleteCalendar = new Map<number, Array<{ startsAt: string; endsAt: string }>>();
  const bookings: BookingSeed[] = [];
  const visits: VisitSeed[] = [];

  for (const workout of workouts) {
    const workoutDate = workout.startsAt.slice(0, 10);
    const eligibleAthletes = athletes.filter((athlete) => {
      if (!athleteHasAccessOnDate(accessWindows, athlete.id, workoutDate)) {
        return false;
      }

      if (!workout.isPast && athlete.statusCode !== 'active') {
        return false;
      }

      const currentEntries = athleteCalendar.get(athlete.id) ?? [];
      return currentEntries.every((entry) => !overlaps(entry.startsAt, entry.endsAt, workout.startsAt, workout.endsAt));
    });

    const occupancyRatio = workout.isPast
      ? (60 + rng.int(0, 35)) / 100
      : (55 + rng.int(0, 30)) / 100;
    const desiredCount = Math.max(1, Math.min(workout.capacity, Math.round(workout.capacity * occupancyRatio), eligibleAthletes.length));
    const chosenAthletes = rng.shuffle(eligibleAthletes).slice(0, desiredCount);
    const completedCount = workout.isPast
      ? Math.max(1, Math.min(chosenAthletes.length, Math.round(chosenAthletes.length * ((80 + rng.int(0, 10)) / 100))))
      : 0;

    chosenAthletes.forEach((athlete, index) => {
      const bookedLeadDays = workout.isPast ? rng.int(1, 7) : rng.int(1, 5);
      const bookedAt = dateTime(
        addDays(workoutDate, -bookedLeadDays),
        `${String(rng.int(7, 20)).padStart(2, '0')}:${String(rng.int(0, 1) * 30).padStart(2, '0')}`,
      );
      const statusCode: BookingStatusCode = workout.isPast ? (index < completedCount ? 'completed' : 'cancelled') : 'booked';
      const reminderEnabled = !workout.isPast && rng.chance(0.35);

      bookings.push({
        athleteId: athlete.id,
        workoutId: workout.id,
        statusCode,
        bookedAt,
        reminderMethodCode: reminderEnabled ? rng.pick(lookupSummary.reminderMethodCodes) : null,
        reminderOffsetCode: reminderEnabled ? rng.pick(lookupSummary.reminderOffsetCodes) : null,
      });

      const athleteEntries = athleteCalendar.get(athlete.id) ?? [];
      athleteEntries.push({ startsAt: workout.startsAt, endsAt: workout.endsAt });
      athleteCalendar.set(athlete.id, athleteEntries);

      if (statusCode === 'completed' && rng.chance(0.9)) {
        const visitMinute = timeToMinutes(workout.startsAt.slice(11, 16)) + rng.int(-12, 15);
        visits.push({
          athleteId: athlete.id,
          workoutId: workout.id,
          visitedAt: dateTime(workoutDate, minutesToTime(Math.max(0, visitMinute))),
        });
      }
    });
  }

  for (const date of getDatesInRange(WORKOUT_RANGE_START, REFERENCE_DATE)) {
    const dayOfWeek = toAppDayOfWeek(date);
    const generalVisitTarget = dayOfWeek >= 6 ? 3 : 5;
    const candidates = athletes.filter((athlete) => athleteHasAccessOnDate(accessWindows, athlete.id, date));
    const selected = rng.shuffle(candidates).slice(0, Math.min(generalVisitTarget, candidates.length));
    const visitTimes = dayOfWeek >= 6 ? ['09:15', '11:00', '13:30'] : ['07:55', '09:10', '12:20', '18:10', '19:05'];

    selected.forEach((athlete, index) => {
      visits.push({
        athleteId: athlete.id,
        workoutId: null,
        visitedAt: dateTime(date, visitTimes[index] ?? `${String(8 + index).padStart(2, '0')}:00`),
      });
    });
  }

  return { bookings, visits: visits.sort((left, right) => left.visitedAt.localeCompare(right.visitedAt)) };
};

const clearBusinessData = (): void => {
  runInTransaction(() => {
    [
      'visits',
      'payments',
      'bookings',
      'workouts',
      'coach_schedule',
      'subscriptions',
      'legacy_coach_availability_backup',
      'athletes',
      'coaches',
    ].forEach((table) => {
      db.prepare(`DELETE FROM ${table}`).run();
    });

    db.prepare(`
      DELETE FROM sqlite_sequence
      WHERE name IN ('athletes', 'coaches', 'coach_schedule', 'workouts', 'bookings', 'subscriptions', 'payments', 'visits')
    `).run();
  });
};

const insertDemoData = (
  athletes: AthleteSeed[],
  subscriptions: SubscriptionSeed[],
  workouts: WorkoutSeed[],
  bookings: BookingSeed[],
  visits: VisitSeed[],
): void => {
  runInTransaction(() => {
    const insertAthlete = db.prepare(`
      INSERT INTO athletes (id, name, status_code, join_date)
      VALUES (?, ?, ?, ?)
    `);
    const insertCoach = db.prepare(`
      INSERT INTO coaches (id, name, specialty, rating)
      VALUES (?, ?, ?, ?)
    `);
    const insertCoachSlot = db.prepare(`
      INSERT INTO coach_schedule (coach_id, day_of_week, start_time, end_time)
      VALUES (?, ?, ?, ?)
    `);
    const insertLegacyBackup = db.prepare(`
      INSERT INTO legacy_coach_availability_backup (coach_id, availability_text, migrated_at)
      VALUES (?, ?, ?)
    `);
    const insertWorkout = db.prepare(`
      INSERT INTO workouts (id, class_name, coach_id, starts_at, ends_at, capacity, type_code, intensity_code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSubscription = db.prepare(`
      INSERT INTO subscriptions (athlete_id, plan_code, start_date, end_date, status_code, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertPayment = db.prepare(`
      INSERT INTO payments (subscription_id, amount_cents, paid_at, payment_type_code)
      VALUES (?, ?, ?, ?)
    `);
    const insertBooking = db.prepare(`
      INSERT INTO bookings (athlete_id, workout_id, status_code, booked_at, reminder_method_code, reminder_offset_code)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertVisit = db.prepare(`
      INSERT INTO visits (athlete_id, workout_id, visited_at)
      VALUES (?, ?, ?)
    `);

    athletes.forEach((athlete) => {
      insertAthlete.run(athlete.id, athlete.name, athlete.statusCode, athlete.joinDate);
    });

    coachSeeds.forEach((coach) => {
      insertCoach.run(coach.id, coach.name, coach.specialty, coach.rating);
      coach.workingDays.forEach((dayOfWeek) => {
        insertCoachSlot.run(coach.id, dayOfWeek, coach.morningWindow[0], coach.morningWindow[1]);
        insertCoachSlot.run(coach.id, dayOfWeek, coach.eveningWindow[0], coach.eveningWindow[1]);
      });
    });

    [1, 2, 3].forEach((coachId) => {
      const coach = expectLookupRow(coachSeeds.find((item) => item.id === coachId), `Missing coach ${coachId}.`);
      const legacyText = coach.workingDays
        .map((dayOfWeek) => `${dayOfWeek}:${coach.morningWindow[0]}-${coach.morningWindow[1]},${coach.eveningWindow[0]}-${coach.eveningWindow[1]}`)
        .join('; ');
      insertLegacyBackup.run(coachId, legacyText, `${REFERENCE_DATE}T06:00:00Z`);
    });

    workouts.forEach((workout) => {
      insertWorkout.run(
        workout.id,
        workout.className,
        workout.coachId,
        workout.startsAt,
        workout.endsAt,
        workout.capacity,
        workout.typeCode,
        workout.intensityCode,
      );
    });

    subscriptions.forEach((subscription) => {
      const result = insertSubscription.run(
        subscription.athleteId,
        subscription.planCode,
        subscription.startDate,
        subscription.endDate,
        subscription.statusCode,
        subscription.createdAt,
      );
      insertPayment.run(
        Number(result.lastInsertRowid),
        subscription.amountCents,
        subscription.paidAt,
        subscription.paymentTypeCode,
      );
    });

    bookings.forEach((booking) => {
      insertBooking.run(
        booking.athleteId,
        booking.workoutId,
        booking.statusCode,
        booking.bookedAt,
        booking.reminderMethodCode,
        booking.reminderOffsetCode,
      );
    });

    visits.forEach((visit) => {
      insertVisit.run(visit.athleteId, visit.workoutId, visit.visitedAt);
    });
  });
};

const printSummary = (): void => {
  const summary = db
    .prepare(`
      SELECT
        (SELECT COUNT(*) FROM athletes) AS athletesCount,
        (SELECT COUNT(*) FROM coaches) AS coachesCount,
        (SELECT COUNT(*) FROM coach_schedule) AS coachScheduleCount,
        (SELECT COUNT(*) FROM workouts) AS workoutsCount,
        (SELECT COUNT(*) FROM bookings) AS bookingsCount,
        (SELECT COUNT(*) FROM visits) AS visitsCount,
        (SELECT COUNT(*) FROM subscriptions) AS subscriptionsCount,
        (SELECT COUNT(*) FROM payments) AS paymentsCount,
        (SELECT COUNT(*) FROM athletes WHERE status_code = 'active') AS activeAthletesCount,
        (SELECT COUNT(*) FROM subscriptions WHERE status_code = 'active') AS activeSubscriptionsCount,
        (SELECT COALESCE(SUM(amount_cents), 0) FROM payments WHERE substr(paid_at, 1, 7) = '2026-04') AS aprilRevenueCents
    `)
    .get() as Record<string, number>;

  console.log('Demo database seeded.');
  console.log(`SQLite: ${getDatabasePath()}`);
  console.log(JSON.stringify(summary, null, 2));
};

const seedDemoDatabase = (): void => {
  const lookupSummary = readLookupSummary();
  const baseAthletes = buildAthleteSeeds();
  const { subscriptions, accessWindows, athleteJoinDates } = buildSubscriptionSeeds(baseAthletes, lookupSummary);
  const athletes = updateAthleteJoinDates(baseAthletes, athleteJoinDates);
  const workouts = buildWorkoutSeeds();
  const { bookings, visits } = buildBookingAndVisitSeeds(athletes, workouts, accessWindows, lookupSummary);

  clearBusinessData();
  insertDemoData(athletes, subscriptions, workouts, bookings, visits);
  db.pragma('wal_checkpoint(TRUNCATE)');
  printSummary();
  db.close();
};

seedDemoDatabase();
