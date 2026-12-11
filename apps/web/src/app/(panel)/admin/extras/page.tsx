import type { Metadata } from 'next';
import Link from 'next/link';
import { BUSINESS_PAYMENT_METHODS, EXTRA_LABELS, labelsFor, type ExtraConfig } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { PromoExtraRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { EstadoExtra } from '@/components/extras/EstadoExtra';
import { ConfigExtras } from '@/components/extras/ConfigExtras';

export const metadata: Metadata = { title: 'Extras y publicidad', robots: { index: false } };

export default async function AdminExtrasPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/admin/extras', ['ADMIN', 'SUPPORT']);
  const status = (await searchParams).status;
  const [data, config] = await Promise.all([
    apiGet<{ items: PromoExtraRow[]; total: number }>(`/admin/extras${status ? `?status=${encodeURIComponent(status)}` : ''}`),
    apiGet<ExtraConfig>('/admin/extras/config'),
  ]);
  const ahora = new Date().getTime();
  const medio = (m: string | null) => (m && m in labelsFor(tr.idioma).businessPaymentMethod ? labelsFor(tr.idioma).businessPaymentMethod[m as (typeof BUSINESS_PAYMENT_METHODS)[number]] : m);
  return (
    <>
      <PanelTitle title={tr('Extras y publicidad', 'Extras and advertising')}>
        {tr('Impulsos de temporada, eventos destacados y vitrinas que piden los negocios. Con Wompi se activan solos; si pagan por transferencia, registra aquí el pago. Un impulso pagado después del día de inicio cuenta sus semanas desde el pago.', 'Seasonal boosts, featured events and showcases requested by businesses. Wompi payments go live automatically; for bank transfers, record the payment here. A boost paid after its start date counts its weeks from the payment.')}
      </PanelTitle>
      <ConfigExtras inicial={config} editable={user.role === 'ADMIN'} />
      <StatusTabs
        basePath="/admin/extras"
        current={status}
        options={[{ label: tr('Todos', 'All') }, { value: 'PENDING_PAYMENT', label: tr('Por pagar', 'To pay') }, { value: 'PAID', label: tr('Pagados', 'Paid') }, { value: 'CANCELLED', label: tr('Cancelados', 'Cancelled') }]}
      />
      {data.items.length ? (
        <div className="space-y-3" data-testid="admin-extras">
          {data.items.map((x) => (
            <article key={x.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-2xl space-y-1">
                <p className="font-semibold text-selva-900">
                  {tr(EXTRA_LABELS[x.type])} ·{' '}
                  {x.business ? <Link href={`/negocios/${x.business.slug}`} className="underline-offset-2 hover:underline">{x.business.name}</Link> : x.event ? <Link href={`/eventos/${x.event.slug}`} className="underline-offset-2 hover:underline">{x.event.title}</Link> : null}
                </p>
                <p className="text-xs text-pizarra">{x.code} · {x.destination.name} · {formatDate(x.startsAt, tr.idioma)} – {formatDate(x.endsAt, tr.idioma)}{x.requestedBy ? ` · ${x.requestedBy.fullName} (${x.requestedBy.email}${x.requestedBy.phone ? ` · ${x.requestedBy.phone}` : ''})` : ''}</p>
                <p className="text-sm"><strong>{formatCOP(x.priceCop)}</strong>{x.type === 'IMPULSO_TEMPORADA' ? ` · ${x.weeks} ${x.weeks === 1 ? tr('semana', 'week') : tr('semanas', 'weeks')}` : ''}</p>
                {x.paidAt && <p className="text-xs text-pizarra">{tr('Pagado', 'Paid')} {formatDate(x.paidAt, tr.idioma)} · {medio(x.paymentMethod)} · {x.paymentReference}</p>}
                {x.cancelReason && <p className="text-xs text-coral-600">{tr('Motivo:', 'Reason:')} {x.cancelReason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <EstadoExtra status={x.status} endsAt={x.endsAt} idioma={tr.idioma} ahora={ahora} />
                {x.status === 'PENDING_PAYMENT' && user.role === 'ADMIN' && (
                  <>
                    <ActionDialog label={tr('Registrar pago', 'Record payment')} variant="sol" title={tr('Registrar pago', 'Record payment')} endpoint={`/admin/extras/${x.id}/pay`}
                      fields={[
                        { name: 'method', label: tr('Medio de pago', 'Payment method'), type: 'select', required: true, options: BUSINESS_PAYMENT_METHODS.map((m) => ({ value: m, label: labelsFor(tr.idioma).businessPaymentMethod[m] })) },
                        { name: 'reference', label: tr('Referencia o comprobante', 'Reference or receipt'), required: true },
                      ]}
                      submitLabel={tr('Registrar pago', 'Record payment')} />
                    <ActionDialog label={tr('Cancelar', 'Cancel')} variant="danger" title={tr('Cancelar extra', 'Cancel extra')} endpoint={`/admin/extras/${x.id}/cancel`}
                      fields={[{ name: 'reason', label: tr('Motivo (lo verá el negocio)', 'Reason (the business will see it)'), type: 'textarea', required: true }]}
                      submitLabel={tr('Cancelar extra', 'Cancel extra')} />
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr('No hay extras en esta vista', 'No extras in this view')} />
      )}
    </>
  );
}
