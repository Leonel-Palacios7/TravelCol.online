import type { Metadata } from 'next';
import { BUSINESS_PAYMENT_METHODS, labelsFor } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { AgencyOrderRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { EstadoAgencia } from '@/components/agencia/EstadoAgencia';
import { IconoAgencia } from '@/components/agencia/IconoAgencia';

export const metadata: Metadata = { title: 'Agencia digital', robots: { index: false } };

export default async function AdminAgenciaPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/admin/agencia', ['ADMIN', 'SUPPORT']);
  const status = (await searchParams).status;
  const data = await apiGet<{ items: AgencyOrderRow[]; total: number }>(`/admin/agency/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  return (
    <>
      <PanelTitle title={tr('Agencia digital', 'Digital agency')}>
        {tr('Pedidos de los negocios. Cotiza con un valor y lo que incluye; registra el pago cuando llegue (solo administración) y marca la entrega al terminar. Cada paso le avisa al negocio.', 'Business requests. Quote with a price and what it includes; record the payment when it arrives (admins only) and mark delivery when done. Each step notifies the business.')}
      </PanelTitle>
      <StatusTabs
        basePath="/admin/agencia"
        current={status}
        options={[{ label: tr('Todos', 'All') }, { value: 'REQUESTED', label: tr('Por cotizar', 'To quote') }, { value: 'QUOTED', label: tr('Cotizados', 'Quoted') }, { value: 'PAID', label: tr('En producción', 'In progress') }, { value: 'DELIVERED', label: tr('Entregados', 'Delivered') }, { value: 'CANCELLED', label: tr('Cancelados', 'Cancelled') }]}
      />
      {data.items.length ? (
        <div className="space-y-3" data-testid="admin-agencia">
          {data.items.map((o) => (
            <article key={o.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-2xl space-y-1">
                <p className="flex items-center gap-2 font-semibold text-selva-900"><IconoAgencia icon={o.service.icon} className="h-5 w-5 text-naranja-600" />{o.service.name} · {o.business.name}</p>
                <p className="text-xs text-pizarra">{o.code} · {formatDate(o.createdAt, tr.idioma)}{o.requestedBy ? ` · ${o.requestedBy.fullName} (${o.requestedBy.email}${o.requestedBy.phone ? ` · ${o.requestedBy.phone}` : ''})` : ''}</p>
                <p className="whitespace-pre-line text-sm">{o.notes}</p>
                {o.quoteCop !== null && <p className="text-sm"><strong>{tr('Cotización:', 'Quote:')}</strong> {formatCOP(o.quoteCop)}{o.quoteNotes ? ` · ${o.quoteNotes}` : ''}</p>}
                {o.paidAt && <p className="text-xs text-pizarra">{tr('Pagado', 'Paid')} {formatDate(o.paidAt, tr.idioma)} · {o.paymentMethod && o.paymentMethod in labelsFor(tr.idioma).businessPaymentMethod ? labelsFor(tr.idioma).businessPaymentMethod[o.paymentMethod as (typeof BUSINESS_PAYMENT_METHODS)[number]] : o.paymentMethod} · {o.paymentReference}</p>}
                {o.cancelReason && <p className="text-xs text-coral-600">{tr('Motivo:', 'Reason:')} {o.cancelReason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <EstadoAgencia status={o.status} idioma={tr.idioma} />
                {(o.status === 'REQUESTED' || o.status === 'QUOTED') && (
                  <ActionDialog label={o.status === 'QUOTED' ? tr('Cambiar cotización', 'Change quote') : tr('Cotizar', 'Quote')} variant="primary" title={tr('Cotizar pedido', 'Quote request')} endpoint={`/admin/agency/orders/${o.id}/quote`}
                    fields={[
                      { name: 'quoteCop', label: tr('Valor total (COP)', 'Total (COP)'), type: 'number', required: true, defaultValue: o.quoteCop ? String(o.quoteCop) : undefined },
                      { name: 'quoteNotes', label: tr('Qué incluye y plazos (lo verá el negocio)', 'What it includes and timing (the business will see it)'), type: 'textarea' },
                    ]}
                    submitLabel={tr('Enviar cotización', 'Send quote')} />
                )}
                {o.status === 'QUOTED' && user.role === 'ADMIN' && (
                  <ActionDialog label={tr('Registrar pago', 'Record payment')} variant="sol" title={tr('Registrar pago', 'Record payment')} endpoint={`/admin/agency/orders/${o.id}/pay`}
                    fields={[
                      { name: 'method', label: tr('Medio de pago', 'Payment method'), type: 'select', required: true, options: BUSINESS_PAYMENT_METHODS.map((m) => ({ value: m, label: labelsFor(tr.idioma).businessPaymentMethod[m] })) },
                      { name: 'reference', label: tr('Referencia o comprobante', 'Reference or receipt'), required: true },
                    ]}
                    submitLabel={tr('Registrar pago', 'Record payment')} />
                )}
                {o.status === 'PAID' && (
                  <ActionDialog label={tr('Marcar entregado', 'Mark delivered')} variant="primary" title={tr('Entregar pedido', 'Deliver request')} endpoint={`/admin/agency/orders/${o.id}/deliver`}
                    fields={[{ name: 'notes', label: tr('Mensaje de entrega (opcional)', 'Delivery message (optional)'), type: 'textarea' }]}
                    submitLabel={tr('Marcar entregado', 'Mark delivered')} />
                )}
                {o.status !== 'DELIVERED' && o.status !== 'CANCELLED' && (
                  <ActionDialog label={tr('Cancelar', 'Cancel')} variant="danger" title={tr('Cancelar pedido', 'Cancel request')} endpoint={`/admin/agency/orders/${o.id}/cancel`}
                    fields={[{ name: 'reason', label: tr('Motivo (lo verá el negocio)', 'Reason (the business will see it)'), type: 'textarea', required: true }]}
                    submitLabel={tr('Cancelar pedido', 'Cancel request')} />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr('No hay pedidos en esta vista', 'No requests in this view')} />
      )}
    </>
  );
}
