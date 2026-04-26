import { Calendar, CreditCard, Flame, Users } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useLoaderData, useNavigate } from 'react-router-dom';
import { useAppShell } from '../../app/root';
import {
  cardClass,
  cx,
  formatShortDate,
  formatWorkoutWindow,
  getAthleteStatusMeta,
  getInitials,
  getPlanBadgeClass,
  getReferenceDisplayName,
  getRelativeVisitLabel,
  Panel,
} from '../../app/shared';
import { dashboardLoader } from './loader';

type DashboardLoaderData = Awaited<ReturnType<typeof dashboardLoader>>;

export function DashboardRoute() {
  const dashboard = useLoaderData() as DashboardLoaderData;
  const navigate = useNavigate();
  const { referenceData } = useAppShell();
  const referenceDateLabel = formatShortDate(dashboard.referenceDate);
  const formatTooltipValue = (
    value: unknown,
    name: string | number | undefined,
  ): [string | number, string] => {
    const normalizedValue = Array.isArray(value)
      ? value.join(', ')
      : typeof value === 'number' || typeof value === 'string'
        ? value
        : 0;

    return [normalizedValue, name === 'visits' ? 'Візити' : 'Тренування'];
  };
  const stats: Array<{
    label: string;
    value: string;
    icon: typeof Users;
    action?: React.ReactNode;
  }> = [
    {
      label: 'Активні атлети',
      value: dashboard.stats.activeAthletes.toLocaleString('uk-UA'),
      icon: Users,
      action: (
        <button
          onClick={() => navigate('/athletes')}
          className="text-xs font-bold uppercase tracking-widest text-lime-400"
        >
          До бази
        </button>
      ),
    },
    {
      label: 'Дохід за місяць зрізу',
      value: new Intl.NumberFormat('uk-UA', {
        style: 'currency',
        currency: 'UAH',
        minimumFractionDigits: 2,
      }).format(dashboard.stats.monthlyRevenueCents / 100),
      icon: CreditCard,
    },
    {
      label: 'Відвідування на дату зрізу',
      value: dashboard.stats.visitsToday.toLocaleString('uk-UA'),
      icon: Flame,
    },
    {
      label: 'Тренування на дату зрізу',
      value: dashboard.stats.workoutsToday.toLocaleString('uk-UA'),
      icon: Calendar,
      action: (
        <button
          onClick={() => navigate('/schedule')}
          className="text-xs font-bold uppercase tracking-widest text-lime-400"
        >
          До розкладу
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={cx(cardClass, 'relative overflow-hidden p-6')}>
            <stat.icon size={68} className="absolute -right-4 -top-4 text-zinc-800" />
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-3 font-mono text-4xl font-black tracking-tighter text-white">
              {stat.value}
            </p>
            {stat.action && <div className="mt-4">{stat.action}</div>}
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title="Останні чекіни">
          <div className="space-y-3">
            {dashboard.recentCheckins.map((athlete) => (
              <div
                key={athlete.id}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-800 font-black text-zinc-300">
                    {getInitials(athlete.name)}
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-tight text-white">{athlete.name}</p>
                    <p className="text-xs uppercase tracking-widest text-zinc-500">
                      {getRelativeVisitLabel(athlete.lastVisit)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={cx(
                      'inline-flex rounded px-2 py-1 text-xs font-black uppercase tracking-widest',
                      getPlanBadgeClass(referenceData.membershipPlans, athlete.currentPlanCode),
                    )}
                  >
                    {getReferenceDisplayName(
                      referenceData.membershipPlans,
                      athlete.currentPlanCode,
                    )}
                  </div>
                  <p className="mt-2 text-xs uppercase tracking-widest text-zinc-400">
                    {getAthleteStatusMeta(referenceData.athleteStatuses, athlete.statusCode).label}
                  </p>
                </div>
              </div>
            ))}
            {!dashboard.recentCheckins.length && (
              <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">
                Чекіни відсутні
              </p>
            )}
          </div>
        </Panel>

        <Panel title="На черзі">
          <div className="space-y-3">
            {dashboard.upcomingWorkouts.map((workout) => (
              <div
                key={workout.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3"
              >
                <p className="text-xs font-black uppercase tracking-widest text-lime-400">
                  {formatWorkoutWindow(workout.startsAt, workout.endsAt)}
                </p>
                <p className="mt-2 font-black uppercase tracking-tight text-white">
                  {workout.className}
                </p>
                <p className="mt-1 text-xs uppercase tracking-widest text-zinc-500">
                  {workout.trainer}
                </p>
                <p className="mt-2 text-sm font-mono text-white">
                  {workout.enrolledAthletes.length}/{workout.capacity}
                </p>
              </div>
            ))}
            {!dashboard.upcomingWorkouts.length && (
              <p className="text-sm font-bold uppercase tracking-widest text-zinc-500">
                Тренування відсутні
              </p>
            )}
          </div>
        </Panel>
      </div>

      <Panel
        title="Активність за тиждень"
        action={
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
            Дані з SQLite • {referenceDateLabel}
          </span>
        }
      >
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dashboard.activityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#71717a"
                tick={{ fill: '#71717a', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#71717a"
                tick={{ fill: '#71717a', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#09090b',
                  borderColor: '#27272a',
                  borderRadius: '8px',
                  color: '#fff',
                }}
                formatter={formatTooltipValue}
                labelFormatter={(label, payload) => {
                  const item = payload?.[0]?.payload as { date?: string } | undefined;
                  return item?.date ? `${label} • ${item.date}` : label;
                }}
              />
              <Legend formatter={(value) => (value === 'visits' ? 'Візити' : 'Тренування')} />
              <Line
                type="monotone"
                dataKey="visits"
                stroke="#a3e635"
                strokeWidth={3}
                dot={{ r: 4, fill: '#a3e635', strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="workouts"
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}
