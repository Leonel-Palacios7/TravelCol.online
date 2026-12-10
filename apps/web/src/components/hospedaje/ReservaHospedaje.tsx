'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BedDouble, CalendarDays, Check, Loader2, Users } from 'lucide-react';
import { addDays, AMENITY_LABELS, MAX_NIGHTS, todayInBogota, type CheckoutDto } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { redirectToWompi } from '@/lib/wompi';
import { formatCOP } from '@/lib/format';
import type { LodgingCancellation, LodgingRoomPublic } from '@/lib/types';
import { cn } from '@/lib/cn';
import { Foto } from '@/components/ui/Foto';
import { fotoHabitacion } from '@/lib/fotos';

interface Props {
  slug: string;
  nombre: string;
  loggedIn: boolean;
  /** Habitaciones sin fechas (para mostrarlas antes de buscar). */
  rooms: LodgingRoomPublic[];
  /** Política de cancelación que eligió el hotel (se muestra antes de pagar). */
  cancelacion?: LodgingCancellation;
}

const NOMBRE_POLITICA = { FLEXIBLE: 'Flexible', MODERATE: 'Moderada', STRICT: 'Estricta' } as const;

const fecha = (d: string) => new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

/**
 * Busca disponibilidad por fechas, cotiza cada habitación y aparta la elegida. El pago va por
 * Wompi (PSE, Nequi, Daviplata o tarjeta) y la reserva se confirma cuando Wompi avisa.
 */
export function ReservaHospedaje({ slug, nombre, loggedIn, rooms: iniciales, cancelacion }: Props) {
  const t = useT();
  const router = useRouter();
  const hoy = todayInBogota();
  const [checkIn, setCheckIn] = useState(addDays(hoy, 1));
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
      setError(e instanceof ClientApiError ? (e.fieldErrors[0]?.message ?? e.message) : 'No pudimos consultar la disponibilidad');
    } finally {
      setCargando(false);
    }
  };

  const reservar = async () => {
    if (!elegida) return;
    setError(null);
    setReservando(true);
    try {
      const b = await api<{ id: string }>('/lodging-bookings', { body: { roomId: elegida.id, checkIn, checkOut, guests, contactPhone: telefono, notes: notas } });
      const co = await api<CheckoutDto>(`/me/lodging-bookings/${b.id}/checkout`, { method: 'POST' });
      redirectToWompi(co);
    } catch (e) {
      if (e instanceof ClientApiError && e.status === 401) return router.push(`/ingresar?next=${encodeURIComponent(`/negocios/${slug}#hospedaje`)}`);
      setError(e instanceof ClientApiError ? (e.fieldErrors[0]?.message ?? e.message) : 'No pudimos apartar la habitación');
      setReservando(false);
    }
  };

  if (!iniciales.length) return null;
  const noches = Math.max(0, (Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);

  return (
    <section id="hospedaje" className="mt-10 scroll-mt-28" aria-labelledby="hospedaje-titulo">
      <h2 id="hospedaje-titulo" className="text-xl font-semibold text-selva-900">Habitaciones y disponibilidad</h2>
      <p className="mt-1 text-sm text-pizarra">
        {t('Elige tus fechas, compara habitaciones y reserva con pago seguro por Wompi.')}
        {cancelacion ? ` Cancelación ${NOMBRE_POLITICA[cancelacion.policy].toLowerCase()}.` : ''}
      </p>

      <form
        className="mt-4 grid gap-3 rounded-xl2 bg-white p-4 shadow-tarjeta ring-1 ring-selva-900/5 sm:grid-cols-[1fr_1fr_140px_auto] sm:items-end"
        onSubmit={(e) => { e.preventDefault(); void buscar(); }}
        aria-label={t('Buscar disponibilidad')}
      >
        <div>
          <label htmlFor="checkIn" className="label"><CalendarDays className="mr-1 inline h-4 w-4" aria-hidden />Llegada</label>
          <input id="checkIn" type="date" className="input" min={hoy} max={addDays(hoy, 364)} value={checkIn}
            onChange={(e) => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }} required />
        </div>
        <div>
          <label htmlFor="checkOut" className="label">Salida</label>
          <input id="checkOut" type="date" className="input" min={addDays(checkIn, 1)} max={addDays(checkIn, MAX_NIGHTS)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="guests" className="label"><Users className="mr-1 inline h-4 w-4" aria-hidden />{t('Huéspedes')}</label>
          <input id="guests" type="number" className="input" min={1} max={30} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <button type="submit" className="btn-primary" disabled={cargando}>
          {cargando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Ver disponibilidad
        </button>
      </form>
      {error && <p role="alert" className="mt-3 rounded-xl bg-coral-100 p-3 text-sm text-coral-600">{error}</p>}

      <ul className="mt-5 space-y-4" aria-live="polite">
        {rooms.map((r) => {
          const q = r.quote;
          const disponible = !!q?.bookable;
          return (
            <li key={r.id} className={cn('rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 transition', elegida?.id === r.id ? 'ring-2 ring-naranja-500' : 'ring-selva-900/5')} data-testid="habitacion">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl bg-selva-50 md:aspect-[4/3] md:w-40">
                  <Foto foto={fotoHabitacion(r.id)} alt={t('Foto de referencia: {nombre}', { nombre: r.name })} sizes="(min-width: 768px) 160px, 100vw" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-2 text-lg font-semibold text-selva-900"><BedDouble className="h-5 w-5 text-naranja-600" aria-hidden />{r.name}</h3>
                  <p className="mt-1 text-sm text-pizarra">{r.beds} · hasta {r.maxGuests} {r.maxGuests === 1 ? t('huésped') : t('huéspedes')}</p>
                  <p className="mt-2 text-sm text-tinta/90">{r.description}</p>
                  {r.amenities.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t('Servicios')}>
                      {r.amenities.map((a) => (
                        <li key={a} className="inline-flex items-center gap-1 rounded-full bg-selva-50 px-2.5 py-0.5 text-xs text-selva-900">
                          <Check className="h-3 w-3" aria-hidden />{AMENITY_LABELS[a as keyof typeof AMENITY_LABELS] ?? a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="shrink-0 text-left md:w-48 md:text-right">
                  {q ? (
                    <>
                      <p className="text-2xl font-bold text-selva-900">{formatCOP(q.totalCop)}</p>
                      <p className="text-xs text-pizarra">{q.nights.length} {q.nights.length === 1 ? 'noche' : 'noches'} {t('· impuestos según el hotel')}</p>
                      {!q.fitsGuests ? (
                        <p className="mt-2 text-sm font-medium text-coral-600">{t('Máximo')} {r.maxGuests} {t('huéspedes')}</p>
                      ) : !disponible ? (
                        <p className="mt-2 text-sm font-medium text-coral-600">{t('Sin disponibilidad en esas fechas')}</p>
                      ) : (
                        <>
                          {q.available <= 2 && <p className="mt-1 text-xs font-semibold text-naranja-700">{t('¡Quedan')} {q.available}!</p>}
                          <button type="button" className="btn-primary mt-2 w-full" onClick={() => setElegida(r)}>Reservar</button>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-pizarra">Desde</p>
                      <p className="text-2xl font-bold text-selva-900">{formatCOP(r.basePriceCop)}</p>
                      <p className="text-xs text-pizarra">{t('por noche')}</p>
                    </>
                  )}
                </div>
              </div>

              {elegida?.id === r.id && q && (
                <div className="mt-5 border-t border-selva-900/10 pt-5">
                  <h4 className="font-semibold text-selva-900">{t('Confirma tu reserva')}</h4>
                  <ul className="mt-2 space-y-1 text-sm" aria-label={t('Detalle por noche')}>
                    {q.nights.map((n) => (
                      <li key={n.date} className="flex justify-between"><span className="text-pizarra">{t('Noche del')} {fecha(n.date)}</span><span>{formatCOP(n.priceCop)}</span></li>
                    ))}
                    <li className="flex justify-between border-t border-selva-900/10 pt-1 font-semibold"><span>{t('Total')}</span><span>{formatCOP(q.totalCop)}</span></li>
                  </ul>
                  {loggedIn ? (
                    <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void reservar(); }} aria-label={t('Reservar {p0}', { p0: r.name })}>
                      <div>
                        <label htmlFor="tel-hospedaje" className="label">{t('Celular de contacto')}</label>
                        <input id="tel-hospedaje" className="input" inputMode="tel" autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="310 555 1234" required />
                      </div>
                      <div>
                        <label htmlFor="notas-hospedaje" className="label">{t('Notas para el hotel (opcional)')}</label>
                        <input id="notas-hospedaje" className="input" maxLength={500} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder={t('Hora de llegada, cama extra…')} />
                      </div>
                      {cancelacion && (
                        <p className="rounded-xl bg-arena p-3 text-xs text-tinta/90 sm:col-span-2" data-testid="politica-cancelacion">
                          <strong className="text-selva-900">{t('Cancelación')} {NOMBRE_POLITICA[cancelacion.policy]}:</strong> {cancelacion.description} Se cuenta hasta las 3:00 p. m. del día de llegada.
                        </p>
                      )}
                      <p className="text-xs text-pizarra sm:col-span-2">
                        {t('Apartamos la habitación unos minutos mientras pagas. La reserva queda confirmada cuando Wompi apruebe el pago (PSE, Nequi, Daviplata o tarjeta).')}
                      </p>
                      <div className="flex flex-wrap gap-2 sm:col-span-2">
                        <button type="submit" className="btn-primary" disabled={reservando}>
                          {reservando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Ir a pagar {formatCOP(q.totalCop)}
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => setElegida(null)}>Cambiar</button>
                      </div>
                    </form>
                  ) : (
                    <a href={`/ingresar?next=${encodeURIComponent(`/negocios/${slug}#hospedaje`)}`} className="btn-primary mt-4">{t('Inicia sesión para reservar')}</a>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!buscado && <p className="mt-3 text-xs text-pizarra">{t('Elige fechas para ver precios exactos y disponibilidad en')} {nombre}. {noches > 0 && `(${noches} ${noches === 1 ? 'noche' : 'noches'})`}</p>}
    </section>
  );
}
