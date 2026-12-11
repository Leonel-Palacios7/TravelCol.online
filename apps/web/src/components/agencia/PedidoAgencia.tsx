'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { agencyOrderCreateSchema } from '@travelcol/contracts';
import { useTr } from '@/lib/i18n/cliente';
import { api, ClientApiError } from '@/lib/api-client';
import { Field, FormAlert } from '@/components/forms/Field';
import type { AgencyServiceRow } from '@/lib/types';

type Errores = Partial<Record<'businessId' | 'service' | 'notes', string>>;

/** Formulario para pedir un servicio de la agencia digital para uno de mis negocios. */
export function PedidoAgencia({ negocios, servicios, inicial }: { negocios: Array<{ id: string; name: string }>; servicios: AgencyServiceRow[]; inicial?: string }) {
  const tr = useTr();
  const router = useRouter();
  const uid = useId();
  const id = (n: string) => `${uid}-${n}`;
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);

  async function enviar(form: HTMLFormElement) {
    setError(null);
    const fd = new FormData(form);
    const datos = { businessId: String(fd.get('businessId') ?? ''), service: String(fd.get('service') ?? ''), notes: String(fd.get('notes') ?? '').trim() };
    const r = agencyOrderCreateSchema.safeParse(datos);
    if (!r.success) {
      const e: Errores = {};
      for (const i of r.error.issues) {
        const k = String(i.path[0] ?? '') as keyof Errores;
        e[k] ??= k === 'notes' ? tr('Cuéntanos en al menos 20 caracteres qué necesitas.', 'Tell us what you need in at least 20 characters.') : k === 'businessId' ? tr('Elige el negocio.', 'Choose the business.') : tr('Elige un servicio.', 'Choose a service.');
      }
      setErrores(e);
      const primero = Object.keys(e)[0];
      if (primero) document.getElementById(id(primero))?.focus();
      return;
    }
    setErrores({});
    setEnviando(true);
    try {
      const o = await api<{ code: string }>('/me/agency/orders', { method: 'POST', body: datos });
      setHecho(o.code);
      form.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : tr('No fue posible enviar el pedido.', 'We couldn’t send the request.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form noValidate className="card space-y-4 p-6" data-testid="form-agencia" onSubmit={(e) => { e.preventDefault(); void enviar(e.currentTarget); }}>
      <h2 className="text-lg font-semibold text-selva-900">{tr('Pedir un servicio', 'Request a service')}</h2>
      {hecho && (
        <p className="flex items-center gap-2 rounded-xl bg-selva-50 p-3 text-sm text-selva-800" role="status" data-testid="pedido-enviado">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
          {tr(`Recibimos tu pedido ${hecho}. Te enviamos la cotización por notificación, normalmente en un día hábil.`, `We received your request ${hecho}. We’ll send the quote as a notification, usually within one business day.`)}
        </p>
      )}
      {error && <FormAlert>{error}</FormAlert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={id('businessId')} label={tr('Negocio', 'Business')} error={errores.businessId}>
          <select id={id('businessId')} name="businessId" className="input" defaultValue={negocios.length === 1 ? negocios[0]?.id : ''} aria-invalid={errores.businessId ? true : undefined}>
            {negocios.length > 1 && <option value="" disabled>{tr('Elige un negocio', 'Choose a business')}</option>}
            {negocios.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
        </Field>
        <Field id={id('service')} label={tr('Servicio', 'Service')} error={errores.service}>
          <select id={id('service')} name="service" className="input" defaultValue={inicial ?? ''} aria-invalid={errores.service ? true : undefined}>
            <option value="" disabled>{tr('Elige un servicio', 'Choose a service')}</option>
            {servicios.map((s) => <option key={s.slug} value={s.slug}>{tr(s.name, s.nameEn ?? s.name)}</option>)}
          </select>
        </Field>
      </div>
      <Field id={id('notes')} label={tr('¿Qué necesitas?', 'What do you need?')} error={errores.notes} hint={tr('Cuéntanos tu idea, plazos y cualquier detalle. Con esto preparamos la cotización.', 'Tell us your idea, timing and any details. We use this to prepare the quote.')}>
        <textarea id={id('notes')} name="notes" className="input min-h-28" maxLength={2000} aria-invalid={errores.notes ? true : undefined} />
      </Field>
      <p className="text-xs text-pizarra">{tr('Pedir no tiene costo. Te enviamos una cotización y solo empezamos cuando la aceptes y se registre el pago.', 'Requesting is free. We send you a quote and only start once you accept it and the payment is recorded.')}</p>
      <button type="submit" className="btn-primary" disabled={enviando} data-testid="enviar-agencia">
        {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Enviar pedido', 'Send request')}
      </button>
    </form>
  );
}
