'use client';

import Link from 'next/link';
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

export function EventForm({ prellenado }: { prellenado?: { organizerName?: string; organizerWhatsapp?: string; organizerEmail?: string } }) {
  const uid = useId();
  const [errores, setErrores] = useState<Errores>({});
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
    };
    const r = eventCreateSchema.safeParse(datos);
    if (!r.success) {
      const e: Errores = {};
      for (const i of r.error.issues) {
        const k = String(i.path[0] ?? '');
        if (k && !e[k]) e[k] = k === 'startsAt' && !datos.startsAt ? 'Indica fecha y hora de inicio' : i.message;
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
        setError(err.status === 0 ? 'No hay conexión con TravelCol. Revisa tu internet e inténtalo de nuevo.' : err.status === 429 ? 'Enviaste varios eventos seguidos. Espera un rato e inténtalo de nuevo.' : err.message);
      } else setError('No fue posible enviar el evento.');
    } finally {
      setEnviando(false);
    }
  }

  if (hecho) {
    return (
      <div className="card space-y-3 p-8" data-testid="evento-enviado">
        <p className="flex items-center gap-2 text-lg font-semibold text-selva-900"><CheckCircle2 className="h-6 w-6 text-selva-600" aria-hidden />Recibimos tu evento</p>
        <p className="text-sm text-pizarra">«{hecho}» quedó <strong>en revisión</strong>. El equipo de TravelCol lo revisa (normalmente en menos de un día hábil) y te avisamos por notificación cuando esté publicado.</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Link href="/cuenta/eventos" className="btn-primary">Ver mis eventos</Link>
          <button type="button" className="btn-ghost" onClick={() => setHecho(null)}>Publicar otro</button>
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
        <legend className="mb-2 text-lg font-semibold text-selva-900">El evento</legend>
        <Field id={id('title')} label="Nombre del evento" error={errores.title}>
          <input {...attrs('title')} className="input" maxLength={120} required placeholder="Ej.: Noche de velas en el parque" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={id('category')} label="Tipo" error={errores.category}>
            <select {...attrs('category')} className="input" defaultValue="FIESTA">
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{EVENT_CATEGORY_LABELS[c]}</option>)}
            </select>
          </Field>
          <Field id={id('destination')} label="Municipio" error={errores.destination}>
            <select {...attrs('destination')} className="input" defaultValue="">
              <option value="" disabled>Elige un municipio</option>
              {MUNICIPIOS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
        </div>
        <Field id={id('description')} label="Descripción" error={errores.description} hint="Qué habrá, para quién es y qué deben llevar. Mínimo 20 caracteres.">
          <textarea {...attrs('description')} className="input min-h-32" maxLength={2000} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-selva-900">Cuándo y dónde</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={id('startsAt')} label="Empieza" error={errores.startsAt} hint="Hora de Colombia.">
            <input {...attrs('startsAt')} type="datetime-local" className="input" />
          </Field>
          <Field id={id('endsAt')} label="Termina (opcional)" error={errores.endsAt}>
            <input {...attrs('endsAt')} type="datetime-local" className="input" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={id('venue')} label="Lugar" error={errores.venue}>
            <input {...attrs('venue')} className="input" maxLength={140} placeholder="Ej.: Parque principal" />
          </Field>
          <Field id={id('address')} label="Dirección (opcional)" error={errores.address}>
            <input {...attrs('address')} className="input" maxLength={200} />
          </Field>
        </div>
        <Field id={id('priceText')} label="Precio (opcional)" error={errores.priceText} hint="Ej.: Entrada libre, o $20.000 por persona.">
          <input {...attrs('priceText')} className="input" maxLength={80} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-selva-900">Organizador</legend>
        <p className="-mt-2 text-sm text-pizarra">Estos datos se muestran en el evento para que la gente te escriba.</p>
        <Field id={id('organizerName')} label="Nombre del organizador" error={errores.organizerName}>
          <input {...attrs('organizerName')} className="input" maxLength={120} defaultValue={prellenado?.organizerName} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={id('organizerWhatsapp')} label="WhatsApp" error={errores.organizerWhatsapp} hint="Celular colombiano de 10 dígitos.">
            <input {...attrs('organizerWhatsapp')} type="tel" inputMode="tel" autoComplete="tel" className="input" defaultValue={prellenado?.organizerWhatsapp} />
          </Field>
          <Field id={id('organizerEmail')} label="Correo (opcional)" error={errores.organizerEmail}>
            <input {...attrs('organizerEmail')} type="email" className="input" defaultValue={prellenado?.organizerEmail} />
          </Field>
        </div>
        <Field id={id('externalUrl')} label="Enlace con más información (opcional)" error={errores.externalUrl} hint="Debe empezar por https://">
          <input {...attrs('externalUrl')} type="url" className="input" maxLength={300} />
        </Field>
      </fieldset>

      <p className="text-xs text-pizarra">Publicar es gratis. Revisamos cada evento antes de mostrarlo para evitar engaños; al enviarlo confirmas que la información es real y que puedes compartir estos datos de contacto.</p>
      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={enviando} data-testid="enviar-evento">
        {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Enviar a revisión
      </button>
    </form>
  );
}
