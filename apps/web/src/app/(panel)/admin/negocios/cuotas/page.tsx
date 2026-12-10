import Link from 'next/link';
import { LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { AdminInvoiceRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

import { getT, getIdioma } from '@/lib/i18n/server';
interface Totals { status: string; _count: number; _sum: { amountCop: number | null } }
const ABIERTA = new Set(['PENDING', 'OVERDUE']);
const METODOS = Object.entries(LABELS.businessPaymentMethod).filter(([k]) => k !== 'WOMPI').map(([value, label]) => ({ value, label }));

export default async function AdminCuotasPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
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
        title={t('Cuotas de negocios')}
        actions={
          <>
            <Link href="/admin/negocios" className="btn-ghost">{t('Volver al directorio')}</Link>
            {isAdmin && (
              <ActionDialog label={t('Ejecutar facturación ahora')} variant="sol" small={false} title={t('Ejecutar facturación')} description={t('Emite las cuotas próximas a vencer, marca las vencidas y desactiva a los negocios en mora. Es seguro repetirlo: no duplica cuotas.')} endpoint="/admin/businesses/billing/run" submitLabel={t('Ejecutar')} />
            )}
          </>
        }
      >
        La facturación corre sola cada día. Los pagos con Wompi se registran por webhook; aquí registras pagos en efectivo o transferencia.
      </PanelTitle>
      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        {(['PENDING', 'OVERDUE', 'PAID', 'VOID'] as const).map((s) => (
          <div key={s} className="card p-4">
            <p className="text-xs text-pizarra">{LABELS.businessInvoiceStatus[s]}</p>
            <p className="text-xl font-bold text-selva-900">{formatCOP(tot[s]?._sum.amountCop ?? 0)}</p>
            <p className="text-xs text-pizarra">{tot[s]?._count ?? 0} cuota(s)</p>
          </div>
        ))}
      </div>
      <StatusTabs
        basePath="/admin/negocios/cuotas"
        current={status}
        options={[
          { value: 'OVERDUE', label: 'Vencidas' },
          { value: 'PENDING', label: 'Por pagar' },
          { value: 'PAID', label: 'Pagadas' },
          { value: 'VOID', label: 'Anuladas' },
          { value: 'ALL', label: 'Todas' },
        ]}
      />
      {data.items.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr>
                <th className="px-4 py-2 font-medium">{t('Cuota')}</th><th className="px-2 font-medium">{t('Negocio')}</th><th className="px-2 font-medium">{t('Periodo')}</th>
                <th className="px-2 font-medium">{t('Valor')}</th><th className="px-2 font-medium">{t('Vence')}</th><th className="px-2 font-medium">{t('Estado')}</th><th className="px-4" />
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
                  <td className="px-2 py-3">{formatDate(i.periodStart, idioma)} – {formatDate(i.periodEnd, idioma)}<p className="text-xs text-pizarra">Plan {i.plan.name}</p></td>
                  <td className="px-2 py-3 font-semibold">{formatCOP(i.amountCop)}</td>
                  <td className="px-2 py-3">{formatDate(i.dueAt, idioma)}</td>
                  <td className="px-2 py-3">
                    <StatusBadge status={i.status} kind="invoice" />
                    {i.paidAt && <p className="mt-1 text-xs text-pizarra">{formatDate(i.paidAt, idioma)} · {i.paymentMethod ? (LABELS.businessPaymentMethod as Record<string, string>)[i.paymentMethod] : ''}</p>}
                    {i.paymentReference && <p className="text-xs text-pizarra">Ref. {i.paymentReference}</p>}
                    {i.notes && <p className="text-xs text-pizarra">{i.notes}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {isAdmin && ABIERTA.has(i.status) && (
                      <div className="flex flex-wrap justify-end gap-2">
                        <ActionDialog label={t('Registrar pago')} variant="primary" title={t('Registrar pago de {p0}', { p0: i.code })} description={`${i.business.name} · ${formatCOP(i.amountCop)}. Si el negocio estaba desactivado, se reactiva al registrar el pago.`} endpoint={`/admin/business-invoices/${i.id}/pay`} fields={[{ name: 'method', label: 'Medio de pago', type: 'select', options: METODOS, required: true, defaultValue: 'EFECTIVO' }, { name: 'reference', label: 'Referencia o número de recibo', required: true }, { name: 'notes', label: 'Notas (opcional)', type: 'textarea' }]} submitLabel={t('Registrar')} />
                        <ActionDialog label={t('Anular')} variant="danger" title={t('Anular {p0}', { p0: i.code })} description={t('La cuota deja de cobrarse. Úsalo para errores de facturación.')} endpoint={`/admin/business-invoices/${i.id}/void`} fields={[{ name: 'reason', label: 'Motivo', type: 'textarea', required: true }]} submitLabel={t('Anular')} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={t('No hay cuotas en este estado')} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/cuotas" params={{ status }} />
    </>
  );
}
