import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatPhone } from '@/lib/format';
import type { LodgingBookingRow, LodgingCancellation, LodgingRoomOwner, MyBusiness } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { HabitacionesPanel } from '@/components/hospedaje/HabitacionesPanel';
import { PoliticaCancelacion } from '@/components/hospedaje/PoliticaCancelacion';
import { EstadoHospedaje, fechaCorta } from '@/components/hospedaje/EstadoHospedaje';

/** Panel del hotel: tipos de habitación, calendario por noche y reservas recibidas. */
export default async function HospedajeDuenioPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getTr();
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
      <PanelTitle title={`Hospedaje · ${b.name}`} actions={<Link href="/cuenta/negocios" className="btn-ghost">{tr("Volver a mis negocios", "Back to my businesses")}</Link>}>
        {tr("Publica tus habitaciones, ajusta precios por temporada y recibe reservas pagadas. Con plan Destacado o Premium no cobramos comisión; en el plan Gratis es 8 %. Te transferimos el total menos la comisión (si aplica) y el costo de Wompi.", "Publish your rooms, adjust seasonal prices and receive paid bookings. On Featured or Premium we charge no commission; on the Free plan it is 8%. We transfer the total minus the commission (if any) and Wompi’s fee.")}
      </PanelTitle>
      {!b.rntVerifiedAt && (
        <p className="mb-4 rounded-xl bg-coral-600/10 p-3 text-sm text-coral-600" data-testid="aviso-rnt">
          {b.rntNumber
            ? <>{tr("Tu RNT n.º", "Your RNT no.")} {b.rntNumber} {tr("está pendiente de verificación. Sube el certificado en", "is pending verification. Upload the certificate in")} <Link href={`/cuenta/negocios/${b.id}/verificacion`} className="font-semibold underline">{tr("Verificar negocio", "Verify business")}</Link>{tr(": hasta entonces las habitaciones no se muestran ni se pueden reservar (Ley 2068 de 2020, art. 38).", ": until then rooms are not shown and cannot be booked (Law 2068 of 2020, art. 38).")}</>
            : <>{tr("Para vender habitaciones necesitas el Registro Nacional de Turismo (Ley 2068 de 2020, art. 38). Escríbelo en", "To sell rooms you need the National Tourism Registry (Law 2068 of 2020, art. 38). Enter it in")} <Link href={`/cuenta/negocios/${b.id}`} className="font-semibold underline">{tr("los datos de tu negocio", "your business details")}</Link> {tr("y sube el certificado en Verificar negocio.", "and upload the certificate in Verify business.")}</>}
        </p>
      )}
      {b.status !== 'ACTIVE' && (
        <p className="mb-4 rounded-xl bg-miel-100 p-3 text-sm">{tr("Tu negocio aún no está publicado: las habitaciones se mostrarán cuando esté al día con su mensualidad.", "Your business isn’t published yet: rooms will show once its monthly fee is up to date.")}</p>
      )}

      <section aria-labelledby="hab-titulo" className="mb-10">
        <h2 id="hab-titulo" className="mb-3 text-lg font-semibold text-selva-900">{tr("Habitaciones", "Rooms")}</h2>
        <HabitacionesPanel businessId={id} rooms={rooms} />
      </section>

      <section aria-labelledby="pol-titulo" className="mb-10">
        <h2 id="pol-titulo" className="mb-3 text-lg font-semibold text-selva-900">{tr("Cancelaciones", "Cancellations")}</h2>
        <PoliticaCancelacion businessId={id} actual={politica.policy} />
      </section>

      <section aria-labelledby="res-titulo">
        <h2 id="res-titulo" className="mb-3 text-lg font-semibold text-selva-900">{tr("Reservas", "Bookings")} {proximas.length > 0 && <span className="text-sm font-normal text-pizarra">({proximas.length} {tr("confirmadas por llegar)", "confirmed, arriving soon)")}</span>}</h2>
        {bookings.length ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-arena/60 text-left text-xs text-pizarra">
                <tr>
                  <th className="px-4 py-2 font-medium">{tr("Reserva", "Booking")}</th><th className="px-2 font-medium">{tr("Huésped", "Guest")}</th><th className="px-2 font-medium">{tr("Fechas", "Dates")}</th>
                  <th className="px-2 font-medium">Total</th><th className="px-2 font-medium">{tr("Estado", "Status")}</th><th className="px-4 font-medium">{tr("Te transferimos", "We transfer you")}</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((r) => (
                  <tr key={r.id} className="border-t border-selva-900/5 align-top" data-testid="reserva-hotel">
                    <td className="px-4 py-3"><p className="font-mono text-xs">{r.code}</p><p>{r.roomName}</p></td>
                    <td className="px-2 py-3">
                      <p className="font-medium">{r.guest?.fullName}</p>
                      <p className="text-xs text-pizarra"><a href={`tel:+57${r.contactPhone.replace(/\D/g, '').replace(/^57/, '')}`} className="underline">{formatPhone(r.contactPhone)}</a> · {r.guests} {tr("huésped(es)", "guest(s)")}</p>
                      {r.notes && <p className="text-xs text-pizarra">“{r.notes}”</p>}
                    </td>
                    <td className="px-2 py-3">{fechaCorta(r.checkIn, tr.idioma)} → {fechaCorta(r.checkOut, tr.idioma)}<p className="text-xs text-pizarra">{r.nights} {tr("noche(s)", "night(s)")}</p></td>
                    <td className="px-2 py-3 font-semibold">{formatCOP(r.totalCop)}</td>
                    <td className="px-2 py-3">
                      <EstadoHospedaje status={r.status} />
                      {r.refund && <p className="mt-1 text-xs text-pizarra">{tr("Devolución al huésped:", "Refund to the guest:")} {formatCOP(r.refund.cop)} ({r.refund.percent} %)</p>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {r.payout?.status === 'PAID' ? (
                        <><p className="font-semibold text-selva-900">{formatCOP(r.payout.payoutCop ?? 0)}</p><p className="text-pizarra">{tr("Ref.", "Ref.")} {r.payout.reference}</p></>
                      ) : r.payout?.status === 'PENDING' ? 'Pendiente' : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={tr("Aún no tienes reservas", "You don’t have bookings yet")}>{tr("Cuando un viajero pague una reserva te llegará una notificación.", "When a traveler pays for a booking you’ll get a notification.")}</EmptyState>
        )}
      </section>
    </>
  );
}
