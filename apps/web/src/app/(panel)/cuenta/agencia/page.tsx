import type { Metadata } from 'next';
import Link from 'next/link';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { AgencyOrderRow, AgencyServiceRow, MyBusiness } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { PedidoAgencia } from '@/components/agencia/PedidoAgencia';
import { EstadoAgencia } from '@/components/agencia/EstadoAgencia';
import { IconoAgencia } from '@/components/agencia/IconoAgencia';

export const metadata: Metadata = { title: 'Agencia digital', robots: { index: false } };

export default async function CuentaAgenciaPage({ searchParams }: { searchParams: Promise<{ servicio?: string }> }) {
  const tr = await getTr();
  await requireSession('/cuenta/agencia');
  const servicio = (await searchParams).servicio;
  const [servicios, negocios, pedidos] = await Promise.all([
    apiGet<AgencyServiceRow[]>('/agency/services', { auth: false, revalidate: 300 }),
    apiGet<MyBusiness[]>('/me/businesses'),
    apiGet<AgencyOrderRow[]>('/me/agency/orders'),
  ]);
  return (
    <>
      <PanelTitle title={tr('Agencia digital', 'Digital agency')} actions={<Link href="/agencia-digital" className="btn-ghost">{tr('Ver servicios', 'See services')}</Link>}>
        {tr('Fotos profesionales, redes sociales, página web, Google Maps y logo para tu negocio. Pides, te cotizamos y empezamos cuando registramos el pago.', 'Professional photos, social media, website, Google Maps and logo for your business. You request, we quote, and we start once payment is recorded.')}
      </PanelTitle>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          {negocios.length ? (
            <PedidoAgencia negocios={negocios.map((n) => ({ id: n.id, name: n.name }))} servicios={servicios} inicial={servicios.some((s) => s.slug === servicio) ? servicio : undefined} />
          ) : (
            <EmptyState title={tr('Primero registra tu negocio', 'Register your business first')} action={<Link href="/cuenta/negocios/nuevo" className="btn-primary">{tr('Registrar negocio', 'Register business')}</Link>}>
              {tr('La agencia trabaja para negocios del directorio de TravelCol.', 'The agency works for businesses in the TravelCol directory.')}
            </EmptyState>
          )}
        </div>
        <section aria-labelledby="mis-pedidos">
          <h2 id="mis-pedidos" className="mb-3 text-lg font-semibold text-selva-900">{tr('Mis pedidos', 'My requests')}</h2>
          {pedidos.length ? (
            <ul className="space-y-3" data-testid="pedidos-agencia">
              {pedidos.map((o) => (
                <li key={o.id} className="card space-y-2 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 font-semibold text-selva-900">
                      <IconoAgencia icon={o.service.icon} className="h-5 w-5 text-naranja-600" />
                      {tr(o.service.name, o.service.nameEn ?? o.service.name)}
                    </p>
                    <EstadoAgencia status={o.status} idioma={tr.idioma} />
                  </div>
                  <p className="text-xs text-pizarra">{o.code} · {o.business.name} · {formatDate(o.createdAt, tr.idioma)}</p>
                  <p className="line-clamp-3 text-sm">{o.notes}</p>
                  {o.quoteCop !== null && (
                    <div className="rounded-xl bg-naranja-50 p-3 text-sm" data-testid="cotizacion-agencia">
                      <p><strong>{tr('Cotización:', 'Quote:')}</strong> {formatCOP(o.quoteCop)}</p>
                      {o.quoteNotes && <p className="mt-1 text-pizarra">{o.quoteNotes}</p>}
                      {o.status === 'QUOTED' && <p className="mt-1 text-pizarra">{tr('Para aceptarla, responde la notificación o escríbenos por WhatsApp: el equipo registra tu pago y empezamos.', 'To accept it, reply to the notification or message us on WhatsApp: the team records your payment and we start.')}</p>}
                    </div>
                  )}
                  {o.deliveryNotes && <p className="text-sm text-selva-800">{o.deliveryNotes}</p>}
                  {o.cancelReason && <p className="text-xs text-coral-600">{tr('Motivo:', 'Reason:')} {o.cancelReason}</p>}
                  {(o.status === 'REQUESTED' || o.status === 'QUOTED') && (
                    <ActionDialog label={tr('Cancelar pedido', 'Cancel request')} variant="danger" title={tr('Cancelar pedido', 'Cancel request')} description={tr('El pedido se cierra y no tiene costo.', 'The request is closed at no cost.')} endpoint={`/me/agency/orders/${o.id}/cancel`} submitLabel={tr('Cancelar pedido', 'Cancel request')} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={tr('Aún no tienes pedidos', 'No requests yet')} />
          )}
        </section>
      </div>
    </>
  );
}
