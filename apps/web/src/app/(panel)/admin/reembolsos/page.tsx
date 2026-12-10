import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDateTime } from '@/lib/format';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row {
  id: string; amountCop: number; refundPercent: number; status: string; reason: string; externalReference: string | null; notes: string | null; executedAt: string | null; createdAt: string;
  booking: { code: string; serviceTitle: string; user: { email: string } }; payment: { reference: string; providerTransactionId: string | null };
}

export default async function ReembolsosPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const tr = await getTr();
  const status = (await searchParams).status ?? 'REQUESTED';
  const rows = await apiGet<Row[]>(`/admin/refunds?status=${encodeURIComponent(status)}`);
  return (
    <>
      <PanelTitle title={tr("Reembolsos", "Refunds")}>
        {tr("Ejecuta el reembolso en el panel de Wompi (o por transferencia) y registra aquí su referencia. TravelCol no ejecuta reembolsos automáticos en esta versión.", "Execute the refund in the Wompi dashboard (or by transfer) and record its reference here. TravelCol does not run automatic refunds in this version.")}
      </PanelTitle>
      <StatusTabs basePath="/admin/reembolsos" current={status} options={[{ value: 'REQUESTED', label: tr("Por ejecutar", "To execute") }, { value: 'EXECUTED', label: tr("Ejecutados", "Executed") }, { value: 'REJECTED', label: tr("Rechazados", "Rejected") }]} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((r) => (
            <article key={r.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div>
                <p className="font-semibold text-selva-900">{formatCOP(r.amountCop)} <span className="text-sm font-normal text-pizarra">({r.refundPercent} %)</span></p>
                <p className="text-sm text-pizarra">{tr("Reserva", "Booking")} <span className="font-mono">{r.booking.code}</span> · {r.booking.serviceTitle} · {r.booking.user.email}</p>
                <p className="text-sm text-pizarra">{tr("Pago", "Payment")} <span className="font-mono">{r.payment.reference}</span> {tr("· Transacción Wompi", "· Wompi transaction")} <span className="font-mono">{r.payment.providerTransactionId ?? '—'}</span></p>
                <p className="mt-1 text-sm">{tr("Motivo:", "Reason:")} {r.reason}</p>
                {r.externalReference && <p className="text-sm">{tr("Referencia de reembolso:", "Refund reference:")} <span className="font-mono">{r.externalReference}</span> · {r.executedAt && formatDateTime(r.executedAt, tr.idioma)}</p>}
                {r.notes && <p className="text-sm text-pizarra">{tr("Notas:", "Notes:")} {r.notes}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={r.status} />
                {r.status === 'REQUESTED' && (
                  <>
                    <ActionDialog label={tr("Registrar ejecución", "Record execution")} variant="primary" title={tr("Registrar reembolso ejecutado", "Record executed refund")} description={tr("Usa la referencia que entrega Wompi o el banco. Se registra en el libro contable del proveedor.", "Use the reference given by Wompi or the bank. It is recorded in the provider’s ledger.")} endpoint={`/admin/refunds/${r.id}/decision`} fixed={{ decision: 'MARK_EXECUTED' }} fields={[{ name: 'externalReference', label: tr("Referencia del reembolso", "Refund reference"), required: true }, { name: 'notes', label: tr("Notas", "Notes"), type: 'textarea', required: true }]} submitLabel="Registrar" />
                    <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={tr("Rechazar reembolso", "Reject refund")} endpoint={`/admin/refunds/${r.id}/decision`} fixed={{ decision: 'REJECT' }} fields={[{ name: 'notes', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay reembolsos en este estado", "No refunds with this status")} />
      )}
    </>
  );
}
