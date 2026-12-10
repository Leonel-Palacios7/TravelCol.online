import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatPhone } from '@/lib/format';
import type { LodgingBookingRow, LodgingCancellation, LodgingRoomOwner, MyBusiness } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { HabitacionesPanel } from '@/components/hospedaje/HabitacionesPanel';
import { PoliticaCancelacion } from '@/components/hospedaje/PoliticaCancelacion';
import { EstadoHospedaje, fechaCorta } from '@/components/hospedaje/EstadoHospedaje';

import { getT, getIdioma } from '@/lib/i18n/server';
/** Panel del hotel: tipos de habitación, calendario por noche y reservas recibidas. */
export default async function HospedajeDuenioPage({ params }: { params: Promise<{ id: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const { id } = await params;
  await requireSession(`/cuenta/negocios/${id}/hospedaje`);
  const negocios = await apiGet<MyBusiness[]>('/me/businesses');
  const b = negocios.find((n) => n.id === id);
  if (!b || !b.category.supportsLodging) notFound();
  const [rooms, bookings, politica] = await Promise.all([
    apiGet<LodgingRoomOwner[]>(`/me/businesses/${id}/rooms`),
    apiGet<LodgingBookingRow[]>(`/me/businesses/${id}/lodging-bookings`),
    apiGet<LodgingCancellation>(`/me/businesses/${id}/lodging-policy`),
  ]);
  const proximas = bookings.filter((r) => r.status === 'CONFIRMED');

  return (
    <>
      <PanelTitle title={t('Hospedaje · {p0}', { p0: b.name })} actions={<Link href="/cuenta/negocios" className="btn-ghost">{t('Volver a mis negocios')}</Link>}>
        {t('Publica tus habitaciones, ajusta precios por temporada y recibe reservas pagadas. TravelCol no cobra comisión: te transferimos el total menos el costo de Wompi.')}
      </PanelTitle>
      {!b.rntVerifiedAt && (
        <p className="mb-4 rounded-xl bg-coral-600/10 p-3 text-sm text-coral-600">
          {b.rntNumber
            ? <>Tu RNT n.º {b.rntNumber} {t('está pendiente de verificación. Sube el certificado en')} <Link href={`/cuenta/negocios/${b.id}/verificacion`} className="font-semibold underline">Verificar negocio</Link>{t(': hasta entonces las habitaciones no se muestran ni se pueden reservar (Ley 2068 de 2020, art. 38).')}</>
            : <>{t('Para vender habitaciones necesitas el Registro Nacional de Turismo (Ley 2068 de 2020, art. 38). Escríbelo en')} <Link href={`/cuenta/negocios/${b.id}`} className="font-semibold underline">{t('los datos de tu negocio')}</Link> {t('y sube el certificado en Verificar negocio.')}</>}
        </p>
      )}
      {b.status !== 'ACTIVE' && (
        <p className="mb-4 rounded-xl bg-miel-100 p-3 text-sm">{t('Tu negocio aún no está publicado: las habitaciones se mostrarán cuando esté al día con su mensualidad.')}</p>
      )}

      <section aria-labelledby="hab-titulo" className="mb-10">
        <h2 id="hab-titulo" className="mb-3 text-lg font-semibold text-selva-900">Habitaciones</h2>
        <HabitacionesPanel businessId={id} rooms={rooms} />
      </section>

      <section aria-labelledby="pol-titulo" className="mb-10">
        <h2 id="pol-titulo" className="mb-3 text-lg font-semibold text-selva-900">Cancelaciones</h2>
        <PoliticaCancelacion businessId={id} actual={politica.policy} />
      </section>

      <section aria-labelledby="res-titulo">
        <h2 id="res-titulo" className="mb-3 text-lg font-semibold text-selva-900">Reservas {proximas.length > 0 && <span className="text-sm font-normal text-pizarra">({proximas.length} {t('confirmadas por llegar)')}</span>}</h2>
        {bookings.length ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-arena/60 text-left text-xs text-pizarra">
                <tr>
                  <th className="px-4 py-2 font-medium">{t('Reserva')}</th><th className="px-2 font-medium">{t('Huésped')}</th><th className="px-2 font-medium">{t('Fechas')}</th>
                  <th className="px-2 font-medium">{t('Total')}</th><th className="px-2 font-medium">{t('Estado')}</th><th className="px-4 font-medium">{t('Te transferimos')}</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((r) => (
                  <tr key={r.id} className="border-t border-selva-900/5 align-top" data-testid="reserva-hotel">
                    <td className="px-4 py-3"><p className="font-mono text-xs">{r.code}</p><p>{t(r.roomName)}</p></td>
                    <td className="px-2 py-3">
                      <p className="font-medium">{r.guest?.fullName}</p>
                      <p className="text-xs text-pizarra"><a href={`tel:+57${r.contactPhone.replace(/\D/g, '').replace(/^57/, '')}`} className="underline">{formatPhone(r.contactPhone)}</a> · {r.guests} huésped(es)</p>
                      {r.notes && <p className="text-xs text-pizarra">“{r.notes}”</p>}
                    </td>
                    <td className="px-2 py-3">{fechaCorta(r.checkIn, idioma)} → {fechaCorta(r.checkOut, idioma)}<p className="text-xs text-pizarra">{r.nights} noche(s)</p></td>
                    <td className="px-2 py-3 font-semibold">{formatCOP(r.totalCop)}</td>
                    <td className="px-2 py-3">
                      <EstadoHospedaje status={r.status} />
                      {r.refund && <p className="mt-1 text-xs text-pizarra">{t('Devolución al huésped:')} {formatCOP(r.refund.cop)} ({r.refund.percent} %)</p>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {r.payout?.status === 'PAID' ? (
                        <><p className="font-semibold text-selva-900">{formatCOP(r.payout.payoutCop ?? 0)}</p><p className="text-pizarra">Ref. {r.payout.reference}</p></>
                      ) : r.payout?.status === 'PENDING' ? 'Pendiente' : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={t('Aún no tienes reservas')}>{t('Cuando un viajero pague una reserva te llegará una notificación.')}</EmptyState>
        )}
      </section>
    </>
  );
}
