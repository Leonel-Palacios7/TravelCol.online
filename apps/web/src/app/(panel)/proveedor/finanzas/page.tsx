import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDate, formatDateTime } from '@/lib/format';
import { getTr } from '@/lib/i18n/server';
import type { LedgerRow } from '@/lib/types';
import { PanelTitle, Section, StatCard, TableCard } from '@/components/panel/PanelShell';
import { Pager } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CuentaDePagos } from '@/components/pagos/CuentaDePagos';

interface Summary {
  grossSalesCop: number; commissionCop: number; refundsCop: number; paidOutCop: number; adjustmentsCop: number; pendingSettlementCop: number;
  settlements: Array<{ id: string; periodEnd: string; grossCop: number; commissionCop: number; refundsCop: number; netCop: number; status: string; payoutReference: string | null; paidAt: string | null }>;
}

export default async function FinanzasPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const tr = await getTr();
  const TYPE: Record<string, string> = { SALE: tr("Venta", "Sale"), COMMISSION: tr("Comisión", "Commission"), REFUND: tr('Reembolso', 'Refund'), COMMISSION_REVERSAL: tr("Reversión de comisión", "Commission reversal"), PAYOUT: tr("Pago recibido", "Payment received"), ADJUSTMENT: tr('Ajuste', 'Adjustment') };
  const page = Number((await searchParams).page ?? 1) || 1;
  const [s, ledger] = await Promise.all([
    apiGet<Summary>('/providers/me/settlements'),
    apiGet<{ items: LedgerRow[]; page: number; pageSize: number; total: number }>(`/providers/me/ledger?page=${page}`),
  ]);
  return (
    <>
      <PanelTitle title={tr("Finanzas", "Finances")}>{tr("Libro contable de solo adición: cada venta, comisión, reembolso y pago queda registrado y no se modifica.", "Append-only ledger: every sale, commission, refund and payment is recorded and never modified.")}</PanelTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={tr("Ventas", "Sales")} value={formatCOP(s.grossSalesCop)} />
        <StatCard label={tr("Comisiones", "Commissions")} value={formatCOP(Math.abs(s.commissionCop))} tone="tierra" />
        <StatCard label={tr("Pagado a ti", "Paid to you")} value={formatCOP(Math.abs(s.paidOutCop))} tone="sol" />
        <StatCard label={tr("Por liquidar", "Pending payout")} value={formatCOP(s.pendingSettlementCop)} tone="neutral" hint={s.refundsCop ? `Reembolsos: ${formatCOP(Math.abs(s.refundsCop))}` : undefined} />
      </div>
      <div className="mt-6"><CuentaDePagos base="/providers/me/payout-account" quien={tr('tus experiencias', 'your experiences')} /></div>
      <Section title={tr("Liquidaciones", "Payouts")}>
        <TableCard>
          <thead><tr><th>{tr("Corte", "Cutoff")}</th><th>{tr("Ventas", "Sales")}</th><th>{tr("Comisión", "Commission")}</th><th>{tr("Reembolsos", "Refunds")}</th><th>{tr("Neto", "Net")}</th><th>{tr("Estado", "Status")}</th><th>{tr("Referencia de pago", "Payment reference")}</th></tr></thead>
          <tbody>
            {s.settlements.map((x) => (
              <tr key={x.id}>
                <td>{formatDate(x.periodEnd, tr.idioma)}</td><td>{formatCOP(x.grossCop)}</td><td>{formatCOP(x.commissionCop)}</td><td>{formatCOP(x.refundsCop)}</td>
                <td className="font-semibold">{formatCOP(x.netCop)}</td><td><StatusBadge status={x.status} /></td>
                <td className="font-mono text-xs">{x.payoutReference ?? '—'}{x.paidAt && <span className="block text-pizarra">{formatDate(x.paidAt, tr.idioma)}</span>}</td>
              </tr>
            ))}
            {!s.settlements.length && <tr><td colSpan={7} className="text-pizarra">{tr("Aún no hay liquidaciones. TravelCol las genera periódicamente con tu saldo por liquidar.", "No payouts yet. TravelCol generates them periodically from your pending balance.")}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
      <Section title={tr("Movimientos", "Transactions")}>
        <TableCard>
          <thead><tr><th>{tr("Fecha", "Date")}</th><th>{tr("Tipo", "Type")}</th><th>{tr("Detalle", "Details")}</th><th className="text-right">{tr("Valor", "Amount")}</th></tr></thead>
          <tbody>
            {ledger.items.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap">{formatDateTime(l.createdAt, tr.idioma)}</td>
                <td>{TYPE[l.type] ?? l.type}</td>
                <td>{l.description}{l.settlementId && <span className="ml-2 text-xs text-selva-700">(liquidado)</span>}</td>
                <td className={`text-right font-mono ${l.amountCop < 0 ? 'text-coral-600' : 'text-selva-800'}`}>{formatCOP(l.amountCop)}</td>
              </tr>
            ))}
            {!ledger.items.length && <tr><td colSpan={4} className="text-pizarra">{tr("Sin movimientos todavía.", "No transactions yet.")}</td></tr>}
          </tbody>
        </TableCard>
        <Pager page={ledger.page} pageSize={ledger.pageSize} total={ledger.total} basePath="/proveedor/finanzas" />
      </Section>
    </>
  );
}
