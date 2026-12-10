'use client';

import { useState } from 'react';
import { CANCELLATION_LABELS_EN, describeCancellationPolicy } from '@travelcol/contracts';
import { useIdioma } from '@/lib/i18n/cliente';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { BedDouble, CalendarDays, Check, Loader2, Users } from 'lucide-react';
import { addDays, AMENITY_LABELS, MAX_NIGHTS, todayInBogota, type CheckoutDto } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { pagarConPaypal, redirectToWompi } from '@/lib/wompi';
import { GaleriaFotos } from '@/components/negocios/GaleriaFotos';
import { formatCOP } from '@/lib/format';
import type { LodgingCancellation, LodgingRoomPublic } from '@/lib/types';
import { cn } from '@/lib/cn';
import { hastaTexto, InsigniaOferta, PrecioAntes } from '@/components/ofertas/Oferta';
import { LogoMarca, LogosPago } from '@/components/pagos/LogosPago';

interface Props {
  slug: string;
  nombre: string;
  loggedIn: boolean;
  /** Habitaciones sin fechas (para mostrarlas antes de buscar). */
  rooms: LodgingRoomPublic[];
  /** Política de cancelación que eligió el hotel (se muestra antes de pagar). */
  cancelacion?: LodgingCancellation;
  /** Muestra el botón de PayPal (MODULO_PAYPAL). */
  conPaypal?: boolean;
}

const NOMBRE_POLITICA = { FLEXIBLE: 'Flexible', MODERATE: 'Moderada', STRICT: 'Estricta' } as const;

const fecha = (d: string, idioma: 'es' | 'en' = 'es') => new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

/**
 * Busca disponibilidad por fechas, cotiza cada habitación y aparta la elegida. El pago va por
 * Wompi (PSE, Nequi, Daviplata o tarjeta) y la reserva se confirma cuando Wompi avisa.
 */
export function ReservaHospedaje({ slug, nombre, loggedIn, rooms: iniciales, cancelacion, conPaypal = true }: Props) {
  const router = useRouter();
  const hoy = todayInBogota();
  const [checkIn, setCheckIn] = useState(addDays(hoy, 1));
  const tr = useTr();
  const idioma = useIdioma();
  const [checkOut, setCheckOut] = useState(addDays(hoy, 3));
  const [guests, setGuests] = useState(2);
  const [rooms, setRooms] = useState<LodgingRoomPublic[]>(iniciales);
  const [buscado, setBuscado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elegida, setElegida] = useState<LodgingRoomPublic | null>(null);
  const [telefono, setTelefono] = useState('');
  const [notas, setNotas] = useState('');
  const [reservando, setReservando] = useState(false);

  const buscar = async () => {
    setError(null);
    setElegida(null);
    setCargando(true);
    try {
      const p = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
      const r = await api<{ rooms: LodgingRoomPublic[] }>(`/businesses/${encodeURIComponent(slug)}/rooms?${p}`);
      setRooms(r.rooms);
      setBuscado(true);
    } catch (e) {
      setError(e instanceof ClientApiError ? (e.fieldErrors[0]?.message ?? e.message) : tr("No pudimos consultar la disponibilidad", "We couldn’t check availability"));
    } finally {
      setCargando(false);
    }
  };

  const reservar = async (medio: 'wompi' | 'paypal' = 'wompi') => {
    if (!elegida) return;
    setError(null);
    setReservando(true);
    try {
      const b = await api<{ id: string }>('/lodging-bookings', { body: { roomId: elegida.id, checkIn, checkOut, guests, contactPhone: telefono, notes: notas } });
      if (medio === 'paypal') return await pagarConPaypal(api, 'hospedaje', b.id);
      const co = await api<CheckoutDto>(`/me/lodging-bookings/${b.id}/checkout`, { method: 'POST' });
      redirectToWompi(co);
    } catch (e) {
      if (e instanceof ClientApiError && e.status === 401) return router.push(`/ingresar?next=${encodeURIComponent(`/negocios/${slug}#hospedaje`)}`);
      setError(e instanceof ClientApiError ? (e.fieldErrors[0]?.message ?? e.message) : tr("No pudimos apartar la habitación", "We couldn’t hold the room"));
      setReservando(false);
    }
  };

  if (!iniciales.length) return null;
  const noches = Math.max(0, (Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);

  return (
    <section id="hospedaje" className="mt-10 scroll-mt-28" aria-labelledby="hospedaje-titulo">
      <h2 id="hospedaje-titulo" className="text-xl font-semibold text-selva-900">{tr("Habitaciones y disponibilidad", "Rooms and availability")}</h2>
      <p className="mt-1 text-sm text-pizarra">
        {tr("Elige tus fechas, compara habitaciones y reserva con pago seguro por Wompi.", "Choose your dates, compare rooms and book with secure payment via Wompi.")}
        {cancelacion ? (idioma === 'en' ? ` ${CANCELLATION_LABELS_EN[cancelacion.policy]} cancellation.` : ` Cancelación ${NOMBRE_POLITICA[cancelacion.policy].toLowerCase()}.`) : ''}
      </p>

      <form
        className="mt-4 grid gap-3 rounded-xl2 bg-white p-4 shadow-tarjeta ring-1 ring-selva-900/5 sm:grid-cols-[1fr_1fr_140px_auto] sm:items-end"
        onSubmit={(e) => { e.preventDefault(); void buscar(); }}
        aria-label={tr("Buscar disponibilidad", "Search availability")}
      >
        <div>
          <label htmlFor="checkIn" className="label"><CalendarDays className="mr-1 inline h-4 w-4" aria-hidden />{tr('Llegada', 'Check-in')}</label>
          <input id="checkIn" type="date" className="input" min={hoy} max={addDays(hoy, 364)} value={checkIn}
            onChange={(e) => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }} required />
        </div>
        <div>
          <label htmlFor="checkOut" className="label">{tr('Salida', 'Check-out')}</label>
          <input id="checkOut" type="date" className="input" min={addDays(checkIn, 1)} max={addDays(checkIn, MAX_NIGHTS)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="guests" className="label"><Users className="mr-1 inline h-4 w-4" aria-hidden />{tr('Huéspedes', 'Guests')}</label>
          <input id="guests" type="number" className="input" min={1} max={30} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <button type="submit" className="btn-primary" disabled={cargando}>
          {cargando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Ver disponibilidad', 'Check availability')}
        </button>
      </form>
      {error && <p role="alert" className="mt-3 rounded-xl bg-coral-100 p-3 text-sm text-coral-600">{error}</p>}

      <ul className="mt-5 space-y-4" aria-live="polite">
        {rooms.map((r) => {
          const q = r.quote;
          const disponible = !!q?.bookable;
          return (
            <li key={r.id} className={cn('rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 transition', elegida?.id === r.id ? 'ring-2 ring-naranja-500' : 'ring-selva-900/5')} data-testid="habitacion">
              {r.photos && r.photos.length > 0 && <GaleriaFotos fotos={r.photos} titulo={r.name} compacta className="mb-4" />}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-selva-900">
                    <BedDouble className="h-5 w-5 text-naranja-600" aria-hidden />{r.name}
                    {r.promo && <InsigniaOferta percent={r.promo.percent} />}
                  </h3>
                  {r.promo && <p className="mt-0.5 text-xs font-medium text-coral-600">{tr('Oferta', 'Deal')} {hastaTexto(r.promo.endsAt, idioma).toLowerCase()} {tr('en todas las noches', 'on every night')}</p>}
                  <p className="mt-1 text-sm text-pizarra">{r.beds} · {tr(`hasta ${r.maxGuests} ${r.maxGuests === 1 ? 'huésped' : 'huéspedes'}`, `up to ${r.maxGuests} ${r.maxGuests === 1 ? 'guest' : 'guests'}`)}</p>
                  <p className="mt-2 text-sm text-tinta/90">{r.description}</p>
                  {r.amenities.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Servicios">
                      {r.amenities.map((a) => (
                        <li key={a} className="inline-flex items-center gap-1 rounded-full bg-selva-50 px-2.5 py-0.5 text-xs text-selva-900">
                          <Check className="h-3 w-3" aria-hidden />{AMENITY_LABELS[a as keyof typeof AMENITY_LABELS] ?? a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="shrink-0 text-left sm:w-52 sm:text-right">
                  {q ? (
                    <>
                      {q.discountPercent > 0 && <PrecioAntes cop={q.listTotalCop} />}
                      <p className={cn('text-2xl font-bold', q.discountPercent > 0 ? 'text-coral-600' : 'text-selva-900')}>{formatCOP(q.totalCop)}</p>
                      <p className="text-xs text-pizarra">{q.nights.length} {tr(q.nights.length === 1 ? 'noche' : 'noches', q.nights.length === 1 ? 'night' : 'nights')} · {tr('impuestos según el hotel', 'taxes per hotel policy')}</p>
                      {!q.fitsGuests ? (
                        <p className="mt-2 text-sm font-medium text-coral-600">{tr(`Máximo ${r.maxGuests} huéspedes`, `Maximum ${r.maxGuests} guests`)}</p>
                      ) : !disponible ? (
                        <p className="mt-2 text-sm font-medium text-coral-600">{tr("Sin disponibilidad en esas fechas", "No availability on those dates")}</p>
                      ) : (
                        <>
                          {q.available <= 2 && <p className="mt-1 text-xs font-semibold text-naranja-700">{tr(`¡Quedan ${q.available}!`, `Only ${q.available} left!`)}</p>}
                          <button type="button" className="btn-primary mt-2 w-full" onClick={() => setElegida(r)}>{tr('Reservar', 'Book')}</button>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-pizarra">{tr("Desde", "From")}</p>
                      {r.promo && <PrecioAntes cop={r.basePriceCop} />}
                      <p className={cn('text-2xl font-bold', r.promo ? 'text-coral-600' : 'text-selva-900')}>{formatCOP(r.promo?.priceFromCop ?? r.basePriceCop)}</p>
                      <p className="text-xs text-pizarra">{tr("por noche", "per night")}</p>
                    </>
                  )}
                </div>
              </div>

              {elegida?.id === r.id && q && (
                <div className="mt-5 border-t border-selva-900/10 pt-5">
                  <h4 className="font-semibold text-selva-900">{tr("Confirma tu reserva", "Confirm your booking")}</h4>
                  <ul className="mt-2 space-y-1 text-sm" aria-label={tr("Detalle por noche", "Nightly breakdown")}>
                    {q.nights.map((n) => (
                      <li key={n.date} className="flex justify-between gap-2">
                        <span className="text-pizarra">{tr('Noche del ', 'Night of ')}{fecha(n.date, idioma)}</span>
                        <span>{n.listPriceCop > n.priceCop && <PrecioAntes cop={n.listPriceCop} className="mr-2 text-xs" />}{formatCOP(n.priceCop)}</span>
                      </li>
                    ))}
                    <li className="flex justify-between border-t border-selva-900/10 pt-1 font-semibold"><span>Total</span><span>{formatCOP(q.totalCop)}</span></li>
                  </ul>
                  {loggedIn ? (
                    <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void reservar(); }} aria-label={tr(`Reservar ${r.name}`, `Book ${r.name}`)}>
                      <div>
                        <label htmlFor="tel-hospedaje" className="label">{tr("Celular de contacto", "Contact mobile")}</label>
                        <input id="tel-hospedaje" className="input" inputMode="tel" autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="310 555 1234" required />
                      </div>
                      <div>
                        <label htmlFor="notas-hospedaje" className="label">{tr("Notas para el hotel (opcional)", "Notes for the hotel (optional)")}</label>
                        <input id="notas-hospedaje" className="input" maxLength={500} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder={tr("Hora de llegada, cama extra…", "Arrival time, extra bed…")} />
                      </div>
                      {cancelacion && (
                        <p className="rounded-xl bg-arena p-3 text-xs text-tinta/90 sm:col-span-2" data-testid="politica-cancelacion">
                          <strong className="text-selva-900">{idioma === 'en' ? `${CANCELLATION_LABELS_EN[cancelacion.policy]} cancellation:` : `Cancelación ${NOMBRE_POLITICA[cancelacion.policy]}:`}</strong> {idioma === 'en' ? describeCancellationPolicy(cancelacion.policy, 'en') : cancelacion.description} {tr('Se cuenta hasta las 3:00 p. m. del día de llegada.', 'Counted up to 3:00 p.m. on the arrival day.')}
                        </p>
                      )}
                      <p className="text-xs text-pizarra sm:col-span-2">
                        {tr('Apartamos la habitación unos minutos mientras pagas. La reserva queda confirmada cuando el pago se apruebe: en pesos con Wompi (PSE, Nequi, Daviplata o tarjeta)', 'We hold the room for a few minutes while you pay. The booking is confirmed once the payment is approved: in pesos with Wompi (PSE, Nequi, Daviplata or card)')}{conPaypal ? tr(' o en dólares con PayPal si viajas desde el exterior.', ' or in US dollars with PayPal if you are traveling from abroad.') : '.'}
                      </p>
                      <LogosPago className="sm:col-span-2" />
                      <div className="flex flex-wrap gap-2 sm:col-span-2">
                        <button type="submit" className="btn-primary" disabled={reservando}>
                          {reservando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Ir a pagar', 'Go to payment')} {formatCOP(q.totalCop)}
                        </button>
                        {conPaypal && (
                          <button type="button" className="btn border border-[#003087]/20 bg-[#ffc439] text-[#003087] hover:bg-[#f2ba36]" disabled={reservando} onClick={() => void reservar('paypal')} data-testid="pagar-paypal">
                            <LogoMarca medio="paypal" color="#003087" className="h-4 w-auto" />
                            {tr("Pagar con PayPal (USD)", "Pay with PayPal (USD)")}
                          </button>
                        )}
                        <button type="button" className="btn-ghost" onClick={() => setElegida(null)}>{tr("Cambiar", "Change")}</button>
                      </div>
                    </form>
                  ) : (
                    <a href={`/ingresar?next=${encodeURIComponent(`/negocios/${slug}#hospedaje`)}`} className="btn-primary mt-4">{tr("Inicia sesión para reservar", "Sign in to book")}</a>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!buscado && <p className="mt-3 text-xs text-pizarra">{tr(`Elige fechas para ver precios exactos y disponibilidad en ${nombre}.`, `Choose dates to see exact prices and availability at ${nombre}.`)} {noches > 0 && `(${noches} ${tr(noches === 1 ? 'noche' : 'noches', noches === 1 ? 'night' : 'nights')})`}</p>}
    </section>
  );
}
