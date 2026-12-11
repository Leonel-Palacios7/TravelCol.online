import type { Metadata } from 'next';
import Link from 'next/link';
import { EXTRA_LABELS, EXTRA_TYPES, todayInBogota, type ExtraPreciosCop, type ExtraType } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import { fechaFiesta, fechasDelAnio } from '@/lib/historia';
import type { DestinationRow, ExtrasPrecios, MyBusiness, PromoExtraRow } from '@/lib/types';
import { PayInvoiceButton } from '@/components/negocios/PayInvoiceButton';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { PedidoExtra, type FiestaSugerida } from '@/components/extras/PedidoExtra';
import { EstadoExtra } from '@/components/extras/EstadoExtra';

export const metadata: Metadata = { title: 'Extras y publicidad', robots: { index: false } };

interface MiEvento { id: string; title: string; status: string; startsAt: string; endsAt: string | null }

export default async function CuentaExtrasPage({ searchParams }: { searchParams: Promise<{ tipo?: string; pago?: string }> }) {
  const tr = await getTr();
  await requireSession('/cuenta/extras');
  const { tipo, pago } = await searchParams;
  const [negocios, eventos, destinos, extras] = await Promise.all([
    apiGet<MyBusiness[]>('/me/businesses'),
    apiGet<MiEvento[]>('/me/events'),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => [] as DestinationRow[]),
    apiGet<PromoExtraRow[]>('/me/extras'),
  ]);
  const config = await apiGet<ExtrasPrecios>('/extras/precios', { auth: false, revalidate: 60 });
  const precios = Object.fromEntries(EXTRA_TYPES.map((t) => [t, config[t].priceCop])) as ExtraPreciosCop;
  const hoy = todayInBogota();
  const anio = Number(hoy.slice(0, 4));
  const fiestas: FiestaSugerida[] = [...fechasDelAnio(anio, tr.idioma), ...fechasDelAnio(anio + 1, tr.idioma)]
    .filter((f) => f.ambito !== 'colombia' && f.fin >= hoy)
    .map((f) => ({ ambito: f.ambito, nombre: f.nombre, inicio: f.inicio, fechaTexto: fechaFiesta(f, tr.idioma) }));
  const slugDe = new Map(destinos.map((d) => [d.id, d.slug]));
  const ahora = new Date().getTime();
  const eventosVigentes = eventos
    .filter((e) => e.status === 'PUBLISHED' && new Date(e.endsAt ?? e.startsAt).getTime() + (e.endsAt ? 0 : 12 * 3_600_000) > ahora)
    .map((e) => ({ id: e.id, title: e.title }));
  return (
    <>
      <PanelTitle title={tr('Extras y publicidad', 'Extras and advertising')} actions={<Link href="/para-negocios#extras" className="btn-ghost">{tr('Ver precios', 'See prices')}</Link>}>
        {tr('Publicidad por temporada aparte de tu plan: aparece en la vitrina durante las fiestas de tu municipio o destaca tu evento en la agenda. Precio fijo y sin comisión.', 'Seasonal advertising on top of your plan: appear in the showcase during your town’s festivals or feature your event in the agenda. Fixed price, no commission.')}
      </PanelTitle>
      {pago && <p className="mb-4 rounded-xl bg-selva-50 p-3 text-sm text-selva-800" role="status" data-testid="retorno-pago-extra">{tr('Volviste de Wompi. Si el pago fue aprobado, el extra se activa en unos segundos; recarga esta página para verlo.', 'You’re back from Wompi. If the payment was approved, the extra goes live in a few seconds; reload this page to see it.')}</p>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          {negocios.length || eventosVigentes.length ? (
            <PedidoExtra
              negocios={negocios.map((n) => ({ id: n.id, name: n.name, destinationSlug: slugDe.get(n.destinationId) ?? '', activo: n.status === 'ACTIVE' }))}
              eventos={eventosVigentes}
              fiestas={fiestas}
              hoy={hoy}
              precios={precios}
              cupos={config.cupos}
              inicial={EXTRA_TYPES.includes(tipo as ExtraType) ? (tipo as ExtraType) : undefined}
            />
          ) : (
            <EmptyState title={tr('Primero registra tu negocio o tu evento', 'Register your business or event first')} action={<div className="flex flex-wrap justify-center gap-2"><Link href="/cuenta/negocios/nuevo" className="btn-primary">{tr('Registrar negocio', 'Register business')}</Link><Link href="/cuenta/eventos/nuevo" className="btn-ghost">{tr('Publicar evento', 'Publish event')}</Link></div>}>
              {tr('Los extras se compran para un negocio del directorio o para un evento publicado.', 'Extras are bought for a directory business or a published event.')}
            </EmptyState>
          )}
        </div>
        <section aria-labelledby="mis-extras">
          <h2 id="mis-extras" className="mb-3 text-lg font-semibold text-selva-900">{tr('Mis extras', 'My extras')}</h2>
          {extras.length ? (
            <ul className="space-y-3" data-testid="mis-extras">
              {extras.map((x) => (
                <li key={x.id} className="card space-y-2 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-selva-900">{tr(EXTRA_LABELS[x.type])} · {x.business?.name ?? x.event?.title}</p>
                    <EstadoExtra status={x.status} endsAt={x.endsAt} idioma={tr.idioma} ahora={ahora} />
                  </div>
                  <p className="text-xs text-pizarra">{x.code} · {x.destination.name} · {formatDate(x.startsAt, tr.idioma)} – {formatDate(x.endsAt, tr.idioma)}{x.type === 'IMPULSO_TEMPORADA' ? ` · ${x.weeks} ${x.weeks === 1 ? tr('semana', 'week') : tr('semanas', 'weeks')}` : ''}</p>
                  <p className="text-sm"><strong>{formatCOP(x.priceCop)}</strong></p>
                  {x.status === 'PENDING_PAYMENT' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-naranja-50 p-3 text-xs text-pizarra">
                      <span>{tr('Paga con Wompi (PSE, Nequi, tarjeta) y se activa solo. También puedes pagar por transferencia y lo activamos al registrarlo.', 'Pay with Wompi (PSE, Nequi, card) and it goes live automatically. You can also pay by bank transfer and we activate it once recorded.')}</span>
                      <PayInvoiceButton endpoint={`/me/extras/${x.id}/checkout`} label={tr('Pagar ahora', 'Pay now')} small />
                    </div>
                  )}
                  {x.cancelReason && <p className="text-xs text-coral-600">{tr('Motivo:', 'Reason:')} {x.cancelReason}</p>}
                  {x.status === 'PENDING_PAYMENT' && (
                    <ActionDialog label={tr('Cancelar solicitud', 'Cancel request')} variant="danger" title={tr('Cancelar solicitud', 'Cancel request')} description={tr('La solicitud se cierra y no tiene costo.', 'The request is closed at no cost.')} endpoint={`/me/extras/${x.id}/cancel`} submitLabel={tr('Cancelar solicitud', 'Cancel request')} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={tr('Aún no has comprado extras', 'No extras yet')} />
          )}
        </section>
      </div>
    </>
  );
}
