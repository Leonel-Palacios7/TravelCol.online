import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDate, formatDateTime } from '@/lib/format';
import type { LedgerRow } from '@/lib/types';
import { PanelTitle, Section, StatCard, TableCard } from '@/components/panel/PanelShell';
import { Pager } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';

import { getT, getIdioma } from '@/lib/i18n/server';
interface Summary {
  grossSalesCop: number; commissionCop: number; refundsCop: number; paidOutCop: number; adjustmentsCop: number; pendingSettlementCop: number;
  settlements: Array<{ id: string; periodEnd: string; grossCop: number; commissionCop: number; refundsCop: number; netCop: number; status: string; payoutReference: string | null; paidAt: string | null }>;
}
const TYPE: Record<string, string> = { SALE: 'Venta', COMMISSION: 'Comisión', REFUND: 'Reembolso', COMMISSION_REVERSAL: 'Reversión de comisión', PAYOUT: 'Pago recibido', ADJUSTMENT: 'Ajuste' };

export default async function FinanzasPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const page = Number((await searchParams).page ?? 1) || 1;
  const [s, ledger] = await Promise.all([
    apiGet<Summary>('/providers/me/settlements'),
    apiGet<{ items: LedgerRow[]; page: number; pageSize: number; total: number }>(`/providers/me/ledger?page=${page}`),
  ]);
  return (
    <>
      <PanelTitle title={t('Finanzas')}>{t('Libro contable de solo adición: cada venta, comisión, reembolso y pago queda registrado y no se modifica.')}</PanelTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('Ventas')} value={formatCOP(s.grossSalesCop)} />
        <StatCard label={t('Comisiones')} value={formatCOP(Math.abs(s.commissionCop))} tone="tierra" />
        <StatCard label={t('Pagado a ti')} value={formatCOP(Math.abs(s.paidOutCop))} tone="sol" />
        <StatCard label={t('Por liquidar')} value={formatCOP(s.pendingSettlementCop)} tone="neutral" hint={s.refundsCop ? `Reembolsos: ${formatCOP(Math.abs(s.refundsCop))}` : undefined} />
      </div>
      <Section title={t('Liquidaciones')}>
        <TableCard>
          <thead><tr><th>{t('Corte')}</th><th>{t('Ventas')}</th><th>{t('Comisión')}</th><th>{t('Reembolsos')}</th><th>{t('Neto')}</th><th>{t('Estado')}</th><th>{t('Referencia de pago')}</th></tr></thead>
          <tbody>
            {s.settlements.map((x) => (
              <tr key={x.id}>
                <td>{formatDate(x.periodEnd, idioma)}</td><td>{formatCOP(x.grossCop)}</td><td>{formatCOP(x.commissionCop)}</td><td>{formatCOP(x.refundsCop)}</td>
                <td className="font-semibold">{formatCOP(x.netCop)}</td><td><StatusBadge status={x.status} /></td>
                <td className="font-mono text-xs">{x.payoutReference ?? '—'}{x.paidAt && <span className="block text-pizarra">{formatDate(x.paidAt, idioma)}</span>}</td>
              </tr>
            ))}
            {!s.settlements.length && <tr><td colSpan={7} className="text-pizarra">{t('Aún no hay liquidaciones. TravelCol las genera periódicamente con tu saldo por liquidar.')}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
      <Section title={t('Movimientos')}>
        <TableCard>
          <thead><tr><th>{t('Fecha')}</th><th>{t('Tipo')}</th><th>{t('Detalle')}</th><th className="text-right">{t('Valor')}</th></tr></thead>
          <tbody>
            {ledger.items.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap">{formatDateTime(l.createdAt, idioma)}</td>
                <td>{t(TYPE[l.type] ?? l.type)}</td>
                <td>{l.description}{l.settlementId && <span className="ml-2 text-xs text-selva-700">{t('(liquidado)')}</span>}</td>
                <td className={`text-right font-mono ${l.amountCop < 0 ? 'text-coral-600' : 'text-selva-800'}`}>{formatCOP(l.amountCop)}</td>
              </tr>
            ))}
            {!ledger.items.length && <tr><td colSpan={4} className="text-pizarra">{t('Sin movimientos todavía.')}</td></tr>}
          </tbody>
        </TableCard>
        <Pager page={ledger.page} pageSize={ledger.pageSize} total={ledger.total} basePath="/proveedor/finanzas" />
      </Section>
    </>
  );
}
