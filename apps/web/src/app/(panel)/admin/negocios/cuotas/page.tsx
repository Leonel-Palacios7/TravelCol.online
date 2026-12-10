import Link from 'next/link';
import { LABELS, labelsFor } from '@travelcol/contracts';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { AdminInvoiceRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Totals { status: string; _count: number; _sum: { amountCop: number | null } }
const ABIERTA = new Set(['PENDING', 'OVERDUE']);
const METODOS = Object.entries(LABELS.businessPaymentMethod).filter(([k]) => k !== 'WOMPI').map(([value, label]) => ({ value, label }));

export default async function AdminCuotasPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const user = await requireSession('/admin/negocios/cuotas', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status ?? 'OVERDUE';
  const page = Math.max(1, Number(sp.page) || 1);
  const params = new URLSearchParams({ page: String(page), pageSize: '30' });
  if (status !== 'ALL') params.set('status', status);
  const data = await apiGet<Paged<AdminInvoiceRow> & { totals: Totals[] }>(`/admin/business-invoices?${params}`);
  const isAdmin = user.role === 'ADMIN';
  const tot = Object.fromEntries(data.totals.map((t) => [t.status, t]));

  return (
    <>
      <PanelTitle
        title={tr("Cuotas de negocios", "Business invoices")}
        actions={
          <>
            <Link href="/admin/negocios" className="btn-ghost">{tr("Volver al directorio", "Back to the directory")}</Link>
            {isAdmin && (
              <ActionDialog label={tr("Ejecutar facturación ahora", "Run billing now")} variant="sol" small={false} title={tr("Ejecutar facturación", "Run billing")} description={tr("Emite las cuotas próximas a vencer, marca las vencidas y desactiva a los negocios en mora. Es seguro repetirlo: no duplica cuotas.", "Issues invoices about to come due, marks overdue ones and deactivates businesses in arrears. Safe to repeat: it does not duplicate invoices.")} endpoint="/admin/businesses/billing/run" submitLabel="Ejecutar" />
            )}
          </>
        }
      >
        La facturación corre sola cada día. Los pagos con Wompi se registran por webhook; aquí registras pagos en efectivo o transferencia.
      </PanelTitle>
      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        {(['PENDING', 'OVERDUE', 'PAID', 'VOID'] as const).map((s) => (
          <div key={s} className="card p-4">
            <p className="text-xs text-pizarra">{LBL.businessInvoiceStatus[s]}</p>
            <p className="text-xl font-bold text-selva-900">{formatCOP(tot[s]?._sum.amountCop ?? 0)}</p>
            <p className="text-xs text-pizarra">{tot[s]?._count ?? 0} {tr("cuota(s)", "invoice(s)")}</p>
          </div>
        ))}
      </div>
      <StatusTabs
        basePath="/admin/negocios/cuotas"
        current={status}
        options={[
          { value: 'OVERDUE', label: tr("Vencidas", "Overdue") },
          { value: 'PENDING', label: tr("Por pagar", "To pay") },
          { value: 'PAID', label: tr("Pagadas", "Paid") },
          { value: 'VOID', label: tr("Anuladas", "Voided") },
          { value: 'ALL', label: tr("Todas", "All") },
        ]}
      />
      {data.items.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr>
                <th className="px-4 py-2 font-medium">{tr("Cuota", "Invoice")}</th><th className="px-2 font-medium">{tr("Negocio", "Business")}</th><th className="px-2 font-medium">{tr("Periodo", "Period")}</th>
                <th className="px-2 font-medium">{tr("Valor", "Amount")}</th><th className="px-2 font-medium">{tr("Vence", "Due")}</th><th className="px-2 font-medium">{tr("Estado", "Status")}</th><th className="px-4" />
              </tr>
            </thead>
            <tbody>
              {data.items.map((i) => (
                <tr key={i.id} className="border-t border-selva-900/5 align-top">
                  <td className="px-4 py-3 font-mono text-xs">{i.code}</td>
                  <td className="px-2 py-3">
                    <p className="font-medium">{i.business.name}</p>
                    <StatusBadge status={i.business.status} kind="business" className="mt-1" />
                  </td>
                  <td className="px-2 py-3">{formatDate(i.periodStart, tr.idioma)} – {formatDate(i.periodEnd, tr.idioma)}<p className="text-xs text-pizarra">Plan {i.plan.name}</p></td>
                  <td className="px-2 py-3 font-semibold">{formatCOP(i.amountCop)}</td>
                  <td className="px-2 py-3">{formatDate(i.dueAt, tr.idioma)}</td>
                  <td className="px-2 py-3">
                    <StatusBadge status={i.status} kind="invoice" />
                    {i.paidAt && <p className="mt-1 text-xs text-pizarra">{formatDate(i.paidAt, tr.idioma)} · {i.paymentMethod ? (LBL.businessPaymentMethod as Record<string, string>)[i.paymentMethod] : ''}</p>}
                    {i.paymentReference && <p className="text-xs text-pizarra">{tr("Ref.", "Ref.")} {i.paymentReference}</p>}
                    {i.notes && <p className="text-xs text-pizarra">{i.notes}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {isAdmin && ABIERTA.has(i.status) && (
                      <div className="flex flex-wrap justify-end gap-2">
                        <ActionDialog label={tr("Registrar pago", "Record payment")} variant="primary" title={`Registrar pago de ${i.code}`} description={`${i.business.name} · ${formatCOP(i.amountCop)}. Si el negocio estaba desactivado, se reactiva al registrar el pago.`} endpoint={`/admin/business-invoices/${i.id}/pay`} fields={[{ name: 'method', label: tr("Medio de pago", "Payment method"), type: 'select', options: METODOS, required: true, defaultValue: 'EFECTIVO' }, { name: 'reference', label: tr("Referencia o número de recibo", "Reference or receipt number"), required: true }, { name: 'notes', label: tr("Notas (opcional)", "Notes (optional)"), type: 'textarea' }]} submitLabel="Registrar" />
                        <ActionDialog label={tr("Anular", "Void")} variant="danger" title={`Anular ${i.code}`} description={tr("La cuota deja de cobrarse. Úsalo para errores de facturación.", "The invoice is no longer charged. Use it for billing errors.")} endpoint={`/admin/business-invoices/${i.id}/void`} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Anular", "Void")} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={tr("No hay cuotas en este estado", "No invoices with this status")} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/cuotas" params={{ status }} />
    </>
  );
}
