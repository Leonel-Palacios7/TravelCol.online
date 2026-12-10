import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDate } from '@/lib/format';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Balance { providerId: string; businessName: string; unsettledCop: number; settleableCop: number; pendingServiceCop: number }
interface Settlement {
  id: string; periodEnd: string; grossCop: number; commissionCop: number; refundsCop: number; netCop: number; status: string;
  payoutReference: string | null; paidAt: string | null; createdAt: string; provider: { businessName: string }; _count: { entries: number };
}

export default async function LiquidacionesPage() {
  const tr = await getTr();
  const [balances, settlements] = await Promise.all([apiGet<Balance[]>('/admin/settlements/balances'), apiGet<Settlement[]>('/admin/settlements')]);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  return (
    <>
      <PanelTitle title={tr("Liquidaciones a proveedores", "Provider payouts")}>
        {tr("Una liquidación agrupa los movimientos de servicios ya prestados hasta la fecha de corte. El pago se hace fuera de la plataforma y se registra con su referencia.", "A payout groups transactions for services already provided up to the cutoff date. Payment is made outside the platform and recorded with its reference.")}
      </PanelTitle>
      <Section title={tr("Saldos por liquidar", "Balances pending payout")}>
        <TableCard>
          <thead><tr><th>{tr("Proveedor", "Provider")}</th><th className="text-right">{tr("Liquidable hoy", "Payable today")}</th><th className="text-right">{tr("Servicios por prestar", "Services not yet provided")}</th><th className="text-right">{tr("Acción", "Action")}</th></tr></thead>
          <tbody>
            {balances.map((b) => (
              <tr key={b.providerId}>
                <td>{b.businessName}</td>
                <td className={`text-right font-mono ${b.settleableCop < 0 ? 'text-coral-600' : ''}`}>{formatCOP(b.settleableCop)}</td>
                <td className="text-right font-mono text-pizarra">{formatCOP(b.pendingServiceCop)}</td>
                <td className="text-right">
                  {b.settleableCop > 0 ? (
                    <ActionDialog label={tr("Generar liquidación", "Generate payout")} variant="primary" title={`Liquidar a ${b.businessName}`} description={tr("Incluye los movimientos sin liquidar hasta la fecha de corte (hora de Colombia).", "Includes unsettled transactions up to the cutoff date (Colombia time).")} endpoint="/admin/settlements" fixed={{ providerId: b.providerId }} fields={[{ name: 'periodEnd', label: tr("Fecha de corte", "Cutoff date"), type: 'date', required: true, defaultValue: today }]} submitLabel="Generar" />
                  ) : (
                    <span className="text-xs text-pizarra">{tr("Se liquida después de prestado el servicio", "Paid out after the service is provided")}</span>
                  )}
                </td>
              </tr>
            ))}
            {!balances.length && <tr><td colSpan={4} className="text-pizarra">{tr("No hay saldos pendientes.", "No pending balances.")}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
      <Section title={tr("Historial", "History")}>
        <TableCard>
          <thead><tr><th>{tr("Proveedor", "Provider")}</th><th>{tr("Corte", "Cutoff")}</th><th>{tr("Ventas", "Sales")}</th><th>{tr("Comisión", "Commission")}</th><th>{tr("Reembolsos", "Refunds")}</th><th>{tr("Neto", "Net")}</th><th>{tr("Estado", "Status")}</th><th></th></tr></thead>
          <tbody>
            {settlements.map((s) => (
              <tr key={s.id}>
                <td>{s.provider.businessName}<span className="block text-xs text-pizarra">{s._count.entries} {tr("movimientos", "transactions")}</span></td>
                <td>{formatDate(s.periodEnd, tr.idioma)}</td>
                <td>{formatCOP(s.grossCop)}</td><td>{formatCOP(s.commissionCop)}</td><td>{formatCOP(s.refundsCop)}</td>
                <td className="font-semibold">{formatCOP(s.netCop)}</td>
                <td><StatusBadge status={s.status} />{s.payoutReference && <span className="block font-mono text-xs">{s.payoutReference}</span>}</td>
                <td className="text-right">
                  {s.status === 'DRAFT' && (
                    <div className="flex justify-end gap-2">
                      <ActionDialog label={tr("Registrar pago", "Record payment")} variant="primary" title={tr("Registrar pago de la liquidación", "Record payout payment")} description={`Confirma que transferiste ${formatCOP(s.netCop)} a ${s.provider.businessName}.`} endpoint={`/admin/settlements/${s.id}/pay`} fields={[{ name: 'payoutReference', label: tr("Referencia de la transferencia", "Transfer reference"), required: true }, { name: 'notes', label: tr("Notas", "Notes"), type: 'textarea' }]} submitLabel={tr("Registrar pago", "Record payment")} />
                      <ActionDialog label={tr("Anular", "Void")} variant="danger" title={tr("Anular liquidación", "Void payout")} description={tr("Los movimientos vuelven a quedar pendientes de liquidar.", "The transactions go back to pending payout.")} endpoint={`/admin/settlements/${s.id}/cancel`} submitLabel={tr("Anular", "Void")} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!settlements.length && <tr><td colSpan={8} className="text-pizarra">{tr("Aún no hay liquidaciones.", "No payouts yet.")}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
    </>
  );
}
