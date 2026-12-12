'use client';

import Link from 'next/link';
import { EVENT_CATEGORY_LABELS_EN } from '@travelcol/contracts';
import { useIdioma } from '@/lib/i18n/cliente';
import { useTr } from '@/lib/i18n/cliente';
import { useId, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, eventCreateSchema } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { Field, FormAlert } from '@/components/forms/Field';

const MUNICIPIOS = [
  { value: 'villeta', label: 'Villeta' },
  { value: 'sasaima', label: 'Sasaima' },
  { value: 'la-vega', label: 'La Vega' },
];

/** datetime-local ("2026-12-24T19:00") → ISO con la hora de Colombia (UTC-5, sin horario de verano). */
export function aIsoBogota(local: string) {
  return local ? `${local.length === 16 ? `${local}:00` : local}-05:00` : '';
}

type Errores = Partial<Record<string, string>>;

export interface ServicioEntradas { slug: string; title: string; priceCop: number }

export function EventForm({ prellenado, servicios = [] }: { prellenado?: { organizerName?: string; organizerWhatsapp?: string; organizerEmail?: string }; servicios?: ServicioEntradas[] }) {
  const uid = useId();
  const [errores, setErrores] = useState<Errores>({});
  const tr = useTr();
  const idioma = useIdioma();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);
  const id = (n: string) => `${uid}-${n}`;
  const attrs = (n: string) => ({
    id: id(n),
    name: n,
    'aria-invalid': errores[n] ? true : undefined,
    'aria-describedby': errores[n] ? `${id(n)}-error` : undefined,
  });

  async function enviar(form: HTMLFormElement) {
    setError(null);
    const fd = new FormData(form);
    const val = (n: string) => String(fd.get(n) ?? '').trim();
    const datos: Record<string, unknown> = {
      title: val('title'), description: val('description'), category: val('category'), destination: val('destination'),
      venue: val('venue'), address: val('address'), startsAt: aIsoBogota(val('startsAt')), endsAt: aIsoBogota(val('endsAt')),
      priceText: val('priceText'), organizerName: val('organizerName'), organizerWhatsapp: val('organizerWhatsapp'),
      organizerEmail: val('organizerEmail'), externalUrl: val('externalUrl'),
      ticketService: val('ticketService'),
    };
    const r = eventCreateSchema.safeParse(datos);
    if (!r.success) {
      const e: Errores = {};
      for (const i of r.error.issues) {
        const k = String(i.path[0] ?? '');
        if (k && !e[k]) e[k] = k === 'startsAt' && !datos.startsAt ? tr("Indica fecha y hora de inicio", "Enter the start date and time") : i.message;
      }
      setErrores(e);
      const primero = Object.keys(e)[0];
      if (primero) document.getElementById(id(primero))?.focus();
      return;
    }
    setErrores({});
    setEnviando(true);
    try {
      await api('/me/events', { method: 'POST', body: datos });
      setHecho(String(datos.title));
    } catch (err) {
      if (err instanceof ClientApiError) {
        if (err.fieldErrors.length) {
          const e: Errores = {};
          for (const f of err.fieldErrors) { const k = f.path.split('.')[0] ?? ''; e[k] ??= f.message; }
          setErrores(e);
        }
        setError(err.status === 0 ? tr('No hay conexión con TravelCol. Revisa tu internet e inténtalo de nuevo.', 'No connection to TravelCol. Check your internet and try again.') : err.status === 429 ? tr('Enviaste varios eventos seguidos. Espera un rato e inténtalo de nuevo.', 'You sent several events in a row. Wait a while and try again.') : err.message);
      } else setError(tr("No fue posible enviar el evento.", "We couldn’t send the event."));
    } finally {
      setEnviando(false);
    }
  }

  if (hecho) {
    return (
      <div className="card space-y-3 p-8" data-testid="evento-enviado">
        <p className="flex items-center gap-2 text-lg font-semibold text-selva-900"><CheckCircle2 className="h-6 w-6 text-selva-600" aria-hidden />{tr('Recibimos tu evento', 'We received your event')}</p>
        <p className="text-sm text-pizarra">«{hecho}» {tr('quedó ', 'is ')}<strong>{tr('en revisión', 'under review')}</strong>. {tr('El equipo de TravelCol lo revisa (normalmente en menos de un día hábil) y te avisamos por notificación cuando esté publicado.', 'The TravelCol team reviews it (usually within one business day) and we notify you when it is published.')}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Link href="/cuenta/eventos" className="btn-primary">{tr("Ver mis eventos", "See my events")}</Link>
          <button type="button" className="btn-ghost" onClick={() => setHecho(null)}>{tr("Publicar otro", "Publish another")}</button>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="card space-y-5 p-6 sm:p-8"
      data-testid="form-evento"
      onSubmit={(e) => { e.preventDefault(); void enviar(e.currentTarget); }}
    >
      {error && <FormAlert>{error}</FormAlert>}
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-selva-900">{tr("El evento", "The event")}</legend>
        <Field id={id('title')} label={tr("Nombre del evento", "Event name")} error={errores.title}>
          <input {...attrs('title')} className="input" maxLength={120} required placeholder={tr("Ej.: Noche de velas en el parque", "E.g.: Candle night in the park")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
          <Field id={id('category')} label={tr('Tipo', 'Type')} error={errores.category}>
            <select {...attrs('category')} className="input" defaultValue="FIESTA">
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{idioma === 'en' ? EVENT_CATEGORY_LABELS_EN[c] : EVENT_CATEGORY_LABELS[c]}</option>)}
            </select>
          </Field>
          <Field id={id('destination')} label={tr('Municipio', 'Town')} error={errores.destination}>
            <select {...attrs('destination')} className="input" defaultValue="">
              <option value="" disabled>{tr("Elige un municipio", "Choose a town")}</option>
              {MUNICIPIOS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
        </div>
        <Field id={id('description')} label={tr('Descripción', 'Description')} error={errores.description} hint={tr("Qué habrá, para quién es y qué deben llevar. Mínimo 20 caracteres.", "What will happen, who it is for and what to bring. At least 20 characters.")}>
          <textarea {...attrs('description')} className="input min-h-32" maxLength={2000} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-selva-900">{tr("Cuándo y dónde", "When and where")}</legend>
        <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
          <Field id={id('startsAt')} label={tr('Empieza', 'Starts')} error={errores.startsAt} hint={tr("Hora de Colombia.", "Colombia time.")}>
            <input {...attrs('startsAt')} type="datetime-local" className="input" />
          </Field>
          <Field id={id('endsAt')} label={tr("Termina (opcional)", "Ends (optional)")} error={errores.endsAt}>
            <input {...attrs('endsAt')} type="datetime-local" className="input" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
          <Field id={id('venue')} label={tr('Lugar', 'Venue')} error={errores.venue}>
            <input {...attrs('venue')} className="input" maxLength={140} placeholder={tr("Ej.: Parque principal", "E.g.: Main square")} />
          </Field>
          <Field id={id('address')} label={tr("Dirección (opcional)", "Address (optional)")} error={errores.address}>
            <input {...attrs('address')} className="input" maxLength={200} />
          </Field>
        </div>
        <Field id={id('priceText')} label={tr("Precio (opcional)", "Price (optional)")} error={errores.priceText} hint={tr("Ej.: Entrada libre, o $20.000 por persona.", "E.g.: Free entry, or $20,000 per person.")}>
          <input {...attrs('priceText')} className="input" maxLength={80} />
        </Field>
        {servicios.length > 0 && (
          <Field id={id('ticketService')} label={tr('Vender entradas en TravelCol (opcional)', 'Sell tickets on TravelCol (optional)')} error={errores.ticketService} hint={tr('Elige una de tus experiencias publicadas: el botón «Comprar entradas» lleva a ella y el pago, la comisión y el giro funcionan igual que en experiencias.', 'Pick one of your published experiences: the “Buy tickets” button goes there, and payment, commission and payout work the same as for experiences.')}>
            <select {...attrs('ticketService')} className="input" defaultValue="" data-testid="evento-entradas">
              <option value="">{tr('No, solo informativo', 'No, information only')}</option>
              {servicios.map((sv) => <option key={sv.slug} value={sv.slug}>{sv.title} · ${sv.priceCop.toLocaleString('es-CO')}</option>)}
            </select>
          </Field>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-selva-900">{tr("Organizador", "Organizer")}</legend>
        <p className="-mt-2 text-sm text-pizarra">{tr("Estos datos se muestran en el evento para que la gente te escriba.", "These details are shown on the event so people can contact you.")}</p>
        <Field id={id('organizerName')} label={tr("Nombre del organizador", "Organizer name")} error={errores.organizerName}>
          <input {...attrs('organizerName')} className="input" maxLength={120} defaultValue={prellenado?.organizerName} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
          <Field id={id('organizerWhatsapp')} label="WhatsApp" error={errores.organizerWhatsapp} hint={tr("Celular colombiano de 10 dígitos.", "10-digit Colombian mobile number.")}>
            <input {...attrs('organizerWhatsapp')} type="tel" inputMode="tel" autoComplete="tel" className="input" defaultValue={prellenado?.organizerWhatsapp} />
          </Field>
          <Field id={id('organizerEmail')} label={tr("Correo (opcional)", "Email (optional)")} error={errores.organizerEmail}>
            <input {...attrs('organizerEmail')} type="email" className="input" defaultValue={prellenado?.organizerEmail} />
          </Field>
        </div>
        <Field id={id('externalUrl')} label={tr("Enlace con más información (opcional)", "Link with more information (optional)")} error={errores.externalUrl} hint={tr("Debe empezar por https://", "Must start with https://")}>
          <input {...attrs('externalUrl')} type="url" className="input" maxLength={300} />
        </Field>
      </fieldset>

      <p className="text-xs text-pizarra">{tr("Publicar es gratis. Revisamos cada evento antes de mostrarlo para evitar engaños; al enviarlo confirmas que la información es real y que puedes compartir estos datos de contacto.", "Publishing is free. We review every event before showing it to prevent scams; by sending it you confirm the information is real and that you may share these contact details.")}</p>
      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={enviando} data-testid="enviar-evento">
        {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Enviar a revisión', 'Send for review')}
      </button>
    </form>
  );
}
