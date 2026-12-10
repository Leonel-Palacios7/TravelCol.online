import Link from 'next/link';
import { BedDouble, CalendarDays, Users } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP } from '@/lib/format';
import type { LodgingBookingRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormAlert } from '@/components/forms/Field';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { PayInvoiceButton } from '@/components/negocios/PayInvoiceButton';
import { AutoRefresh } from '@/components/negocios/AutoRefresh';
import { EstadoHospedaje, fechaCorta } from '@/components/hospedaje/EstadoHospedaje';

const POLITICA = { FLEXIBLE: 'flexible', MODERATE: 'moderada', STRICT: 'estricta' } as const;

export default async function MisHospedajesPage({ searchParams }: { searchParams: Promise<{ reserva?: string }> }) {
  const tr = await getTr();
  await requireSession('/cuenta/hospedajes');
  const sp = await searchParams;
  const rows = await apiGet<LodgingBookingRow[]>('/me/lodging-bookings');
  const retorno = sp.reserva ? rows.find((r) => r.id === sp.reserva) : undefined;
  const esperando = retorno?.status === 'PENDING_PAYMENT';

  return (
    <>
      <PanelTitle title={tr("Mis hospedajes", "My stays")} actions={<Link href="/negocios?category=hoteles-y-hospedajes" className="btn-ghost">{tr("Buscar hospedaje", "Find lodging")}</Link>}>
        {tr("Tus reservas de hoteles, fincas y hostales del directorio.", "Your bookings at hotels, country estates and hostels in the directory.")}
      </PanelTitle>
      <AutoRefresh active={esperando} />
      {retorno && (
        <div className="mb-4">
          {retorno.status === 'CONFIRMED' ? (
            <FormAlert kind="success">{tr("¡Pago aprobado! Tu reserva", "Payment approved! Your booking")} {retorno.code} {tr("quedó confirmada. El hotel ya fue notificado.", "is confirmed. The hotel has been notified.")}</FormAlert>
          ) : retorno.status === 'PENDING_PAYMENT' ? (
            <FormAlert kind="success">{tr("Estamos esperando la confirmación de Wompi para la reserva", "We are waiting for Wompi’s confirmation for booking")} {retorno.code}{tr(". Esta página se actualiza sola.", ". This page refreshes on its own.")}</FormAlert>
          ) : null}
        </div>
      )}
      {rows.length ? (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="card p-5" data-testid="mi-hospedaje">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-pizarra">{r.code}</p>
                  <h2 className="text-lg font-semibold text-selva-900">
                    {r.businessSlug ? <Link href={`/negocios/${r.businessSlug}`} className="hover:underline">{r.businessName}</Link> : r.businessName}
                  </h2>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-pizarra">
                    <span className="inline-flex items-center gap-1"><BedDouble className="h-4 w-4" aria-hidden />{r.roomName}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden />{fechaCorta(r.checkIn, tr.idioma)} → {fechaCorta(r.checkOut, tr.idioma)} · {r.nights} {r.nights === 1 ? tr('noche', 'night') : tr('noches', 'nights')}</span>
                    <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{r.guests}</span>
                  </p>
                </div>
                <div className="text-right">
                  <EstadoHospedaje status={r.status} />
                  <p className="mt-1 text-lg font-bold text-selva-900">{formatCOP(r.totalCop)}</p>
                </div>
              </div>
              {r.status === 'PENDING_PAYMENT' && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-selva-900/10 pt-4">
                  {r.holdExpiresAt && <p className="mr-auto text-xs text-pizarra">{tr("Apartada hasta las", "Held until")} {new Intl.DateTimeFormat(tr.idioma === 'en' ? 'en-US' : 'es-CO', { timeStyle: 'short', timeZone: 'America/Bogota' }).format(new Date(r.holdExpiresAt))}</p>}
                  <ActionDialog label={tr("Cancelar", "Cancel")} variant="ghost" title={`Cancelar ${r.code}`} description={tr("Liberamos la habitación para otras personas. No se ha hecho ningún cobro.", "We released the room for other guests. No charge was made.")} endpoint={`/me/lodging-bookings/${r.id}/cancel`} submitLabel={tr("Cancelar reserva", "Cancel booking")} />
                  <PayInvoiceButton endpoint={`/me/lodging-bookings/${r.id}/checkout`} label={tr("Pagar ahora", "Pay now")} small />
                </div>
              )}
              {r.cancelQuote && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-selva-900/10 pt-4">
                  <p className="mr-auto text-xs text-pizarra">
                    {tr("Política", "Policy")} {POLITICA[r.cancellationPolicy ?? 'MODERATE']}{tr(". Si cancelas hoy te devolvemos", ". If you cancel today we refund")} {r.cancelQuote.refundCop > 0 ? <strong className="text-selva-900">{formatCOP(r.cancelQuote.refundCop)} ({r.cancelQuote.refundPercent} %)</strong> : <strong className="text-coral-600">{tr("$0 (sin reembolso)", "$0 (no refund)")}</strong>}.
                  </p>
                  <ActionDialog
                    label={tr("Cancelar reserva", "Cancel booking")}
                    variant="danger"
                    title={`Cancelar ${r.code}`}
                    description={`Según la política del hotel te devolvemos ${formatCOP(r.cancelQuote.refundCop)} (${r.cancelQuote.refundPercent} %) al mismo medio de pago. Esta acción no se puede deshacer.`}
                    endpoint={`/me/lodging-bookings/${r.id}/cancel`}
                    fields={[{ name: 'reason', label: tr("Motivo (opcional)", "Reason (optional)"), type: 'textarea' }]}
                    submitLabel="Sí, cancelar"
                  />
                </div>
              )}
              {r.refund && (
                <p className="mt-4 rounded-xl bg-arena p-3 text-sm" data-testid="reembolso">
                  {r.refund.status === 'EXECUTED'
                    ? <>{tr("Te devolvimos", "We refunded")} {formatCOP(r.refund.cop)} {tr("(ref.", "(ref.")} {r.refund.reference}{tr("). Según tu banco o medio de pago, puede tardar unos días en verse.", "). Depending on your bank or payment method, it may take a few days to show.")}</>
                    : r.refund.cop > 0
                      ? <>{tr("Reembolso de", "Refund of")} {formatCOP(r.refund.cop)} ({r.refund.percent} {tr("%) en trámite. Te avisaremos cuando se haga.", "%) in progress. We’ll let you know when it is done.")}</>
                      : <>{tr("Cancelada sin reembolso según la política del hotel.", "Cancelled without refund under the hotel’s policy.")}</>}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={tr("Aún no tienes reservas de hospedaje", "You don’t have any lodging bookings yet")} action={<Link href="/negocios?category=hoteles-y-hospedajes" className="btn-primary">{tr("Ver hoteles y fincas", "See hotels and country estates")}</Link>}>
          {tr("Busca por fechas en la ficha de cada hotel y reserva con pago seguro.", "Search by dates on each hotel’s page and book with secure payment.")}
        </EmptyState>
      )}
    </>
  );
}
