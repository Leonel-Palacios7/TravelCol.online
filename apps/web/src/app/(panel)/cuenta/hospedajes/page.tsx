import Link from 'next/link';
import { BedDouble, CalendarDays, Users } from 'lucide-react';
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

import { getT, getIdioma } from '@/lib/i18n/server';
const POLITICA = { FLEXIBLE: 'flexible', MODERATE: 'moderada', STRICT: 'estricta' } as const;

export default async function MisHospedajesPage({ searchParams }: { searchParams: Promise<{ reserva?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  await requireSession('/cuenta/hospedajes');
  const sp = await searchParams;
  const rows = await apiGet<LodgingBookingRow[]>('/me/lodging-bookings');
  const retorno = sp.reserva ? rows.find((r) => r.id === sp.reserva) : undefined;
  const esperando = retorno?.status === 'PENDING_PAYMENT';

  return (
    <>
      <PanelTitle title={t('Mis hospedajes')} actions={<Link href="/negocios?category=hoteles-y-hospedajes" className="btn-ghost">{t('Buscar hospedaje')}</Link>}>
        {t('Tus reservas de hoteles, fincas y hostales del directorio.')}
      </PanelTitle>
      <AutoRefresh active={esperando} />
      {retorno && (
        <div className="mb-4">
          {retorno.status === 'CONFIRMED' ? (
            <FormAlert kind="success">{t('¡Pago aprobado! Tu reserva')} {retorno.code} {t('quedó confirmada. El hotel ya fue notificado.')}</FormAlert>
          ) : retorno.status === 'PENDING_PAYMENT' ? (
            <FormAlert kind="success">{t('Estamos esperando la confirmación de Wompi para la reserva')} {retorno.code}{t('. Esta página se actualiza sola.')}</FormAlert>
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
                    <span className="inline-flex items-center gap-1"><BedDouble className="h-4 w-4" aria-hidden />{t(r.roomName)}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden />{fechaCorta(r.checkIn, idioma)} → {fechaCorta(r.checkOut, idioma)} · {r.nights} {t(r.nights === 1 ? 'noche' : 'noches')}</span>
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
                  {r.holdExpiresAt && <p className="mr-auto text-xs text-pizarra">{t('Apartada hasta las')} {new Intl.DateTimeFormat('es-CO', { timeStyle: 'short', timeZone: 'America/Bogota' }).format(new Date(r.holdExpiresAt))}</p>}
                  <ActionDialog label={t('Cancelar')} variant="ghost" title={t('Cancelar {p0}', { p0: r.code })} description={t('Liberamos la habitación para otras personas. No se ha hecho ningún cobro.')} endpoint={`/me/lodging-bookings/${r.id}/cancel`} submitLabel={t('Cancelar reserva')} />
                  <PayInvoiceButton endpoint={`/me/lodging-bookings/${r.id}/checkout`} label={t('Pagar ahora')} small />
                </div>
              )}
              {r.cancelQuote && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-selva-900/10 pt-4">
                  <p className="mr-auto text-xs text-pizarra">
                    {t('Política')} {t(POLITICA[r.cancellationPolicy ?? 'MODERATE'])}{t('. Si cancelas hoy te devolvemos')} {r.cancelQuote.refundCop > 0 ? <strong className="text-selva-900">{formatCOP(r.cancelQuote.refundCop)} ({r.cancelQuote.refundPercent} %)</strong> : <strong className="text-coral-600">{t('$0 (sin reembolso)')}</strong>}.
                  </p>
                  <ActionDialog
                    label={t('Cancelar reserva')}
                    variant="danger"
                    title={t('Cancelar {p0}', { p0: r.code })}
                    description={`Según la política del hotel te devolvemos ${formatCOP(r.cancelQuote.refundCop)} (${r.cancelQuote.refundPercent} %) al mismo medio de pago. Esta acción no se puede deshacer.`}
                    endpoint={`/me/lodging-bookings/${r.id}/cancel`}
                    fields={[{ name: 'reason', label: 'Motivo (opcional)', type: 'textarea' }]}
                    submitLabel={t('Sí, cancelar')}
                  />
                </div>
              )}
              {r.refund && (
                <p className="mt-4 rounded-xl bg-arena p-3 text-sm" data-testid="reembolso">
                  {r.refund.status === 'EXECUTED'
                    ? <>Te devolvimos {formatCOP(r.refund.cop)} (ref. {r.refund.reference}). Según tu banco o medio de pago, puede tardar unos días en verse.</>
                    : r.refund.cop > 0
                      ? <>{t('Reembolso de')} {formatCOP(r.refund.cop)} ({r.refund.percent} {t('%) en trámite. Te avisaremos cuando se haga.')}</>
                      : <>{t('Cancelada sin reembolso según la política del hotel.')}</>}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t('Aún no tienes reservas de hospedaje')} action={<Link href="/negocios?category=hoteles-y-hospedajes" className="btn-primary">{t('Ver hoteles y fincas')}</Link>}>
          {t('Busca por fechas en la ficha de cada hotel y reserva con pago seguro.')}
        </EmptyState>
      )}
    </>
  );
}
