'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { CalendarDays, CheckCircle2, Loader2 } from 'lucide-react';
import { EXTRA_MAX_SEMANAS, EXTRA_PRECIOS, extraCreateSchema, extraPrecio, type ExtraType } from '@travelcol/contracts';
import { useTr } from '@/lib/i18n/cliente';
import { api, ClientApiError } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import { Field, FormAlert } from '@/components/forms/Field';

export interface NegocioExtra { id: string; name: string; destinationSlug: string; activo: boolean }
export interface EventoExtra { id: string; title: string }
/** Fiesta próxima de un municipio: sugiere desde cuándo comprar el impulso. */
export interface FiestaSugerida { ambito: string; nombre: string; inicio: string; fechaTexto: string }

type Errores = Partial<Record<'businessId' | 'startDate' | 'weeks' | 'eventId', string>>;

/** Formulario para comprar un extra: impulso de temporada (por semanas) o evento destacado. */
export function PedidoExtra({ negocios, eventos, fiestas, hoy, inicial }: { negocios: NegocioExtra[]; eventos: EventoExtra[]; fiestas: FiestaSugerida[]; hoy: string; inicial?: ExtraType }) {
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

  const municipio = negocios.find((n) => n.id === negocio)?.destinationSlug;
  const sugeridas = fiestas.filter((f) => f.ambito === municipio).slice(0, 3);
  const total = extraPrecio(tipo, semanas);

  async function enviar(form: HTMLFormElement) {
    setError(null);
    const fd = new FormData(form);
    const datos = tipo === 'IMPULSO_TEMPORADA'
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
          {tr(`Recibimos tu solicitud ${hecho}. El equipo te contacta con los datos de pago; se activa cuando lo registremos.`, `We received your request ${hecho}. The team will contact you with the payment details; it goes live once recorded.`)}
        </p>
      )}
      {error && <FormAlert>{error}</FormAlert>}
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-selva-900">{tr('¿Qué quieres?', 'What do you want?')}</legend>
        {([
          ['IMPULSO_TEMPORADA', tr('Impulso de temporada', 'Seasonal boost'), tr(`${formatCOP(EXTRA_PRECIOS.IMPULSO_TEMPORADA.priceCop)} por semana · tu negocio en la vitrina del inicio, del calendario de fiestas y de tu municipio.`, `${formatCOP(EXTRA_PRECIOS.IMPULSO_TEMPORADA.priceCop)} per week · your business in the showcase on the home page, the festival calendar and your town.`)],
          ['EVENTO_DESTACADO', tr('Evento destacado', 'Featured event'), tr(`${formatCOP(EXTRA_PRECIOS.EVENTO_DESTACADO.priceCop)} pago único · tu evento primero y resaltado en la agenda hasta que termine.`, `${formatCOP(EXTRA_PRECIOS.EVENTO_DESTACADO.priceCop)} one-time · your event first and highlighted in the agenda until it ends.`)],
        ] as const).map(([v, t, d]) => (
          <label key={v} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 text-sm transition ${tipo === v ? 'border-naranja-500 bg-naranja-50' : 'border-naranja-100 hover:border-naranja-300'}`}>
            <input type="radio" name="type" value={v} checked={tipo === v} onChange={() => setTipo(v)} className="mt-1 accent-naranja-600" data-testid={`tipo-${v}`} />
            <span><span className="block font-semibold text-selva-900">{t}</span><span className="text-pizarra">{d}</span></span>
          </label>
        ))}
      </fieldset>

      {tipo === 'IMPULSO_TEMPORADA' ? (
        activos.length ? (
          <>
            <Field id={id('businessId')} label={tr('Negocio', 'Business')} error={errores.businessId}>
              <select id={id('businessId')} className="input" value={negocio} onChange={(e) => setNegocio(e.target.value)} aria-invalid={errores.businessId ? true : undefined} data-testid="extra-negocio">
                {activos.length > 1 && <option value="" disabled>{tr('Elige un negocio', 'Choose a business')}</option>}
                {activos.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </Field>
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
        ) : (
          <p className="rounded-xl bg-arena p-3 text-sm text-pizarra">{tr('Necesitas un negocio activo en el directorio para comprar un impulso de temporada.', 'You need an active business in the directory to buy a seasonal boost.')}</p>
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
        <span>{tr('Total', 'Total')}{tipo === 'IMPULSO_TEMPORADA' ? ` (${semanas} × ${formatCOP(EXTRA_PRECIOS.IMPULSO_TEMPORADA.priceCop)})` : ''}</span>
        <strong className="text-lg text-selva-900">{formatCOP(total)}</strong>
      </p>
      <p className="text-xs text-pizarra">{tr('Precio fijo, sin comisión. El equipo te contacta con los datos de pago (transferencia, Nequi o efectivo) y se activa cuando lo registremos. Si pagas después del día de inicio, las semanas cuentan desde el pago.', 'Fixed price, no commission. We send the payment details (bank transfer, Nequi or cash) and it goes live once recorded. If you pay after the start date, the weeks count from the payment.')}</p>
      <button type="submit" className="btn-primary" disabled={enviando || (tipo === 'IMPULSO_TEMPORADA' ? !activos.length : !eventos.length)} data-testid="enviar-extra">
        {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Solicitar', 'Request')}
      </button>
    </form>
  );
}
