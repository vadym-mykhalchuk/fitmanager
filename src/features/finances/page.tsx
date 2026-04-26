import { useLoaderData } from 'react-router-dom';
import { useAppShell } from '../../app/root';
import { Panel, cx, formatCurrency, formatDateTimeUtc, getPlanBadgeClass, getReferenceDisplayName } from '../../app/shared';
import { financesLoader } from './loader';

type FinancesLoaderData = Awaited<ReturnType<typeof financesLoader>>;

export function FinancesRoute() {
  const payments = useLoaderData() as FinancesLoaderData;
  const { referenceData } = useAppShell();
  const sortedPayments = [...payments].sort((left, right) => right.paidAt.localeCompare(left.paidAt));

  return (
    <Panel title="Історія оплат">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800 text-left text-xs font-bold uppercase tracking-widest text-zinc-500">
              <th className="py-3 pr-4">Дата</th>
              <th className="py-3 pr-4">Атлет</th>
              <th className="py-3 pr-4">Тариф</th>
              <th className="py-3 pr-4">Тип</th>
              <th className="py-3 text-right">Сума</th>
            </tr>
          </thead>
          <tbody>
            {sortedPayments.map((payment) => (
              <tr key={payment.id} className="border-b border-zinc-800/50">
                <td className="py-4 pr-4 text-sm font-mono text-zinc-400">{formatDateTimeUtc(payment.paidAt)}</td>
                <td className="py-4 pr-4 font-bold uppercase tracking-tight text-white">{payment.athleteName}</td>
                <td className="py-4 pr-4">
                  <span
                    className={cx(
                      'rounded px-2 py-1 text-xs font-black uppercase tracking-widest',
                      getPlanBadgeClass(referenceData.membershipPlans, payment.planCode),
                    )}
                  >
                    {getReferenceDisplayName(referenceData.membershipPlans, payment.planCode)}
                  </span>
                </td>
                <td className="py-4 pr-4 text-sm uppercase tracking-widest text-zinc-300">{payment.paymentTypeLabel}</td>
                <td className="py-4 text-right font-mono text-lime-400">{formatCurrency(payment.amountCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!sortedPayments.length && (
          <p className="py-8 text-center text-sm font-bold uppercase tracking-widest text-zinc-500">Платежі відсутні</p>
        )}
      </div>
    </Panel>
  );
}
