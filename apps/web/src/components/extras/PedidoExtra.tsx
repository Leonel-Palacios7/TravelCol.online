'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { CalendarDays, CheckCircle2, Loader2 } from 'lucide-react';
import { esVitrina, EXTRA_MAX_SEMANAS, extraCreateSchema, extraPrecio, type ExtraPreciosCop, type ExtraType } from '@travelcol/contracts';
import { useTr } from '@/lib/i18n/cliente';
import { api, ClientApiError } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import { Field, FormAlert } from '@/components/forms/Field';
import type { SemanaVitrina } from '@/lib/types';

export interface NegocioExtra { id: string; name: string; destinationSlug: string; activo: boolean }
export interface EventoExtra { id: string; title: string }
/** Fiesta próxima de un municipio: sugiere desde cuándo comprar el impulso. */
export interface FiestaSugerida { ambito: string; nombre: string; inicio: string; fechaTexto: string }

type Errores = Partial<Record<'businessId' | 'startDate' | 'weeks' | 'eventId' | 'weekStart', string>>;

/** Formulario para comprar un extra: impulso de temporada, evento destacado o un cupo en las vitrinas de temporada. */
export function PedidoExtra({ negocios, eventos, fiestas, hoy, inicial, precios, cupos }: { negocios: NegocioExtra[]; eventos: EventoExtra[]; fiestas: FiestaSugerida[]; hoy: string; inicial?: ExtraType; precios: ExtraPreciosCop; cupos: number }) {
  const tr = useTr();
  const router = useRouter();
  const uid = useId();
  const id = (n: string) => `${uid}-${n}`;
  const activos = negocios.filter((n) => n.activo);
  const [tipo, setTipo] = useState<ExtraType>(inicial ?? (activos.length ? 'IMPULSO_TEMPORADA' : 'EVENTO_DESTACADO'));
  const [negocio, setNegocio] = useState(activos.length === 1 ? activos[0]!.id : '');
  const [inicio, setInicio] = useState(hoy);
  const [semanas, setSemanas] = useState(1);
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);

  const [semanaVitrina, setSemanaVitrina] = useState('');
  const [semanasVitrina, setSemanasVitrina] = useState<SemanaVitrina[] | null>(null);
  const municipio = negocios.find((n) => n.id === negocio)?.destinationSlug;
  const sugeridas = fiestas.filter((f) => f.ambito === municipio).slice(0, 3);
  const vitrina = esVitrina(tipo);
  const total = extraPrecio(tipo, vitrina ? 1 : semanas, precios);

  // Semanas de temporada con cupo para la vitrina elegida en el municipio del negocio.
  useEffect(() => {
    if (!vitrina || !municipio) return;
    let vivo = true;
    api<SemanaVitrina[]>(`/extras/semanas?destination=${encodeURIComponent(municipio)}&type=${tipo}`, { method: 'GET' })
      .then((r) => { if (vivo) { setSemanasVitrina(r); setSemanaVitrina(r.find((x) => x.libres > 0)?.inicio ?? ''); } })
      .catch(() => { if (vivo) setSemanasVitrina([]); });
    return () => { vivo = false; setSemanasVitrina(null); };
  }, [vitrina, municipio, tipo]);

  async function enviar(form: HTMLFormElement) {
    setError(null);
    const fd = new FormData(form);
    const datos = vitrina
      ? { type: tipo, businessId: negocio, weekStart: semanaVitrina }
      : tipo === 'IMPULSO_TEMPORADA'
        ? { type: tipo, businessId: negocio, startDate: inicio, weeks: semanas }
        : { type: tipo, eventId: String(fd.get('eventId') ?? '') };
    const r = extraCreateSchema.safeParse(datos);
    if (!r.success) {
      const e: Errores = {};
      for (const i of r.error.issues) {
        const k = String(i.path[0] ?? '') as keyof Errores;
        e[k] ??= k === 'businessId' ? tr('Elige el negocio.', 'Choose the business.')
          : k === 'eventId' ? tr('Elige el evento.', 'Choose the event.')
          : k === 'startDate' ? tr('Elige el día de inicio.', 'Choose the start date.')
          : k === 'weekStart' ? tr('Elige una semana con cupo.', 'Choose a week with space.')
          : tr(`Entre 1 y ${EXTRA_MAX_SEMANAS} semanas.`, `Between 1 and ${EXTRA_MAX_SEMANAS} weeks.`);
      }
      setErrores(e);
      const primero = Object.keys(e)[0];
      if (primero) document.getElementById(id(primero))?.focus();
      return;
    }
    if (tipo === 'IMPULSO_TEMPORADA' && inicio < hoy) {
      setErrores({ startDate: tr('El inicio no puede ser una fecha pasada.', 'The start date can’t be in the past.') });
      return;
    }
    setErrores({});
    setEnviando(true);
    try {
      const x = await api<{ code: string }>('/me/extras', { method: 'POST', body: datos });
      setHecho(x.code);
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : tr('No fue posible enviar la solicitud.', 'We couldn’t send the request.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form noValidate className="card space-y-4 p-6" data-testid="form-extra" onSubmit={(e) => { e.preventDefault(); void enviar(e.currentTarget); }}>
      <h2 className="text-lg font-semibold text-selva-900">{tr('Comprar un extra', 'Buy an extra')}</h2>
      {hecho && (
        <p className="flex items-center gap-2 rounded-xl bg-selva-50 p-3 text-sm text-selva-800" role="status" data-testid="extra-enviado">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
          {tr(`Recibimos tu solicitud ${hecho}. Págala en «Mis extras» con Wompi y se activa sola, o por transferencia y la activamos al registrar el pago.`, `We received your request ${hecho}. Pay it under “My extras” with Wompi and it goes live automatically, or by bank transfer and we activate it once recorded.`)}
        </p>
      )}
      {error && <FormAlert>{error}</FormAlert>}
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-selva-900">{tr('¿Qué quieres?', 'What do you want?')}</legend>
        {([
          ['IMPULSO_TEMPORADA', tr('Impulso de temporada', 'Seasonal boost'), tr(`${formatCOP(precios.IMPULSO_TEMPORADA)} por semana · primero en tu categoría y en las búsquedas, con «Patrocinado», y en la guía de tu municipio.`, `${formatCOP(precios.IMPULSO_TEMPORADA)} per week · first in your category and in searches, marked “Sponsored”, and in your town guide.`)],
          ['EVENTO_DESTACADO', tr('Evento destacado', 'Featured event'), tr(`${formatCOP(precios.EVENTO_DESTACADO)} pago único · tu evento primero y resaltado en la agenda hasta que termine.`, `${formatCOP(precios.EVENTO_DESTACADO)} one-time · your event first and highlighted in the agenda until it ends.`)],
          ['VITRINA_INICIO', tr('Vitrina en el inicio', 'Home page showcase'), tr(`${formatCOP(precios.VITRINA_INICIO)} por semana · tu negocio en la portada de TravelCol en semanas de fiestas, fechas especiales o festivos. ${cupos} cupos por municipio.`, `${formatCOP(precios.VITRINA_INICIO)} per week · your business on the TravelCol home page during festival weeks, special dates or holidays. ${cupos} spots per town.`)],
          ['VITRINA_CALENDARIO', tr('Vitrina en el calendario', 'Calendar showcase'), tr(`${formatCOP(precios.VITRINA_CALENDARIO)} por semana · tu negocio en la agenda de eventos y el calendario de fiestas en semanas de temporada. ${cupos} cupos por municipio.`, `${formatCOP(precios.VITRINA_CALENDARIO)} per week · your business in the events agenda and festival calendar during peak weeks. ${cupos} spots per town.`)],
        ] as const).map(([v, t, d]) => (
          <label key={v} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 text-sm transition ${tipo === v ? 'border-naranja-500 bg-naranja-50' : 'border-naranja-100 hover:border-naranja-300'}`}>
            <input type="radio" name="type" value={v} checked={tipo === v} onChange={() => setTipo(v)} className="mt-1 accent-naranja-600" data-testid={`tipo-${v}`} />
            <span><span className="block font-semibold text-selva-900">{t}</span><span className="text-pizarra">{d}</span></span>
          </label>
        ))}
      </fieldset>

      {tipo !== 'EVENTO_DESTACADO' ? (
        activos.length ? (
          <>
            <Field id={id('businessId')} label={tr('Negocio', 'Business')} error={errores.businessId}>
              <select id={id('businessId')} className="input" value={negocio} onChange={(e) => setNegocio(e.target.value)} aria-invalid={errores.businessId ? true : undefined} data-testid="extra-negocio">
                {activos.length > 1 && <option value="" disabled>{tr('Elige un negocio', 'Choose a business')}</option>}
                {activos.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </Field>
            {vitrina ? (
              <Field id={id('weekStart')} label={tr('Semana', 'Week')} error={errores.weekStart} hint={tr('Solo semanas de fiestas de tu municipio, fechas especiales o festivos, de lunes a domingo.', 'Only weeks with your town’s festivals, special dates or holidays, Monday to Sunday.')}>
                {semanasVitrina === null ? (
                  <p className="input flex items-center gap-2 text-pizarra"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{negocio ? tr('Buscando semanas…', 'Looking for weeks…') : tr('Elige primero el negocio', 'Choose the business first')}</p>
                ) : semanasVitrina.length ? (
                  <select id={id('weekStart')} className="input" value={semanaVitrina} onChange={(e) => setSemanaVitrina(e.target.value)} aria-invalid={errores.weekStart ? true : undefined} data-testid="extra-semana-vitrina">
                    <option value="" disabled>{tr('Elige una semana', 'Choose a week')}</option>
                    {semanasVitrina.map((w) => (
                      <option key={w.inicio} value={w.inicio} disabled={w.libres === 0}>
                        {w.inicio} → {w.fin} · {w.motivos.join(', ')} · {w.libres === 0 ? tr('sin cupos', 'full') : tr(`${w.libres} de ${w.cupos} cupos`, `${w.libres} of ${w.cupos} spots`)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="input text-pizarra">{tr('No hay semanas de temporada en los próximos meses.', 'No peak weeks in the coming months.')}</p>
                )}
              </Field>
            ) : (
            <>
            {sugeridas.length > 0 && (
              <div className="rounded-xl bg-arena p-3 text-sm" data-testid="fiestas-sugeridas">
                <p className="mb-2 font-semibold text-selva-900">{tr('Próximas fiestas de tu municipio', 'Upcoming festivals in your town')}</p>
                <ul className="flex flex-wrap gap-2">
                  {sugeridas.map((f) => (
                    <li key={f.nombre + f.inicio}>
                      <button type="button" className="inline-flex items-center gap-1.5 rounded-full border border-naranja-300 bg-white px-3 py-1 text-xs font-semibold text-naranja-800 hover:bg-naranja-50" onClick={() => setInicio(f.inicio < hoy ? hoy : f.inicio)}>
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden />{f.nombre} · {f.fechaTexto}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-pizarra">{tr('Toca una fiesta para empezar ese día. Las fechas aproximadas conviene confirmarlas con la alcaldía.', 'Tap a festival to start that day. Approximate dates should be confirmed with the town hall.')}</p>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id={id('startDate')} label={tr('Desde', 'From')} error={errores.startDate}>
                <input id={id('startDate')} type="date" className="input" min={hoy} value={inicio} onChange={(e) => setInicio(e.target.value)} aria-invalid={errores.startDate ? true : undefined} data-testid="extra-inicio" />
              </Field>
              <Field id={id('weeks')} label={tr('Semanas', 'Weeks')} error={errores.weeks}>
                <select id={id('weeks')} className="input" value={semanas} onChange={(e) => setSemanas(Number(e.target.value))} data-testid="extra-semanas">
                  {Array.from({ length: EXTRA_MAX_SEMANAS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? tr('semana', 'week') : tr('semanas', 'weeks')}</option>)}
                </select>
              </Field>
            </div>
            </>
            )}
          </>
        ) : (
          <p className="rounded-xl bg-arena p-3 text-sm text-pizarra">{tr('Necesitas un negocio activo en el directorio para comprar este extra.', 'You need an active business in the directory to buy this extra.')}</p>
        )
      ) : eventos.length ? (
        <Field id={id('eventId')} label={tr('Evento', 'Event')} error={errores.eventId}>
          <select id={id('eventId')} name="eventId" className="input" defaultValue={eventos.length === 1 ? eventos[0]!.id : ''} aria-invalid={errores.eventId ? true : undefined} data-testid="extra-evento">
            {eventos.length > 1 && <option value="" disabled>{tr('Elige un evento', 'Choose an event')}</option>}
            {eventos.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        </Field>
      ) : (
        <p className="rounded-xl bg-arena p-3 text-sm text-pizarra">{tr('Necesitas un evento publicado y por realizarse. Publícalo en «Mis eventos»; cuando lo aprobemos podrás destacarlo.', 'You need a published, upcoming event. Publish it in “My events”; once approved you can feature it.')}</p>
      )}

      <p className="flex items-baseline justify-between rounded-xl bg-naranja-50 p-3 text-sm" data-testid="extra-total">
        <span>{tr('Total', 'Total')}{tipo === 'IMPULSO_TEMPORADA' ? ` (${semanas} × ${formatCOP(precios.IMPULSO_TEMPORADA)})` : vitrina ? ` (${tr('1 semana', '1 week')})` : ''}</span>
        <strong className="text-lg text-selva-900">{formatCOP(total)}</strong>
      </p>
      <p className="text-xs text-pizarra">{tr('Precio fijo, sin comisión. Pagas en línea con Wompi y se activa solo, o por transferencia y se activa cuando lo registremos. Si el impulso se paga después del día de inicio, las semanas cuentan desde el pago. Una vitrina sin pagar guarda tu cupo 2 días.', 'Fixed price, no commission. Pay online with Wompi and it goes live automatically, or by bank transfer and it goes live once recorded. If a boost is paid after the start date, the weeks count from the payment. An unpaid showcase holds your slot for 2 days.')}</p>
      <button type="submit" className="btn-primary" disabled={enviando || (tipo === 'EVENTO_DESTACADO' ? !eventos.length : !activos.length || (vitrina && !semanaVitrina))} data-testid="enviar-extra">
        {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Solicitar', 'Request')}
      </button>
    </form>
  );
}
