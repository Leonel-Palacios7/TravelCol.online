'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CheckCircle2, Copy, Loader2, Send } from 'lucide-react';
import { contactSchema, LABELS, PQR_TYPES, type ContactInput, type PqrType } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from './Field';
import { useT } from '@/components/preferencias/Preferencias';

const MIN_MENSAJE = 20;
const MAX_MENSAJE = 4000;

/**
 * Formulario de PQR: valida en el navegador con el mismo esquema que la API, radica la solicitud,
 * muestra el número de radicado (con botón para copiarlo) y envía la confirmación al correo.
 * Si la persona inició sesión, llega con su nombre y correo.
 */
export function ContactForm({ initialType, nombre, correo }: { initialType?: string; nombre?: string; correo?: string }) {
  const [radicado, setRadicado] = useState<{ codigo: string; email: string } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const type = (PQR_TYPES as readonly string[]).includes(initialType ?? '') ? (initialType as PqrType) : 'PETICION';
  const defaults = { type, fullName: nombre ?? '', email: correo ?? '' };
  const { register, handleSubmit, formState, reset, control } = useForm<ContactInput>({ resolver: zodResolver(contactSchema), defaultValues: defaults });
  const e = formState.errors;
  const largo = (useWatch({ control, name: 'message' }) ?? '').trim().length;

  if (radicado) {
    return (
      <div className="card p-6 sm:p-8" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-selva-100 text-selva-700"><CheckCircle2 className="h-6 w-6" aria-hidden /></span>
        <h2 className="mt-4 text-xl font-semibold text-selva-900">{t('Recibimos tu solicitud')}</h2>
        <p className="mt-2 text-sm text-pizarra">{t('Guarda tu número de radicado. Te enviamos una confirmación a {email} y te responderemos por ese medio.', { email: radicado.email })}</p>
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-crema p-4 ring-1 ring-naranja-200">
          <span>
            <span className="block text-xs text-pizarra">{t('Número de radicado')}</span>
            <span className="font-mono text-lg font-bold tracking-wide text-selva-900">{radicado.codigo}</span>
          </span>
          <button
            type="button"
            className="btn-ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(radicado.codigo);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 2000);
              } catch { /* el navegador no permite copiar: el número sigue visible */ }
            }}
          >
            {copiado ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{copiado ? t('Copiado') : t('Copiar')}
          </button>
        </div>
        <p className="mt-4 text-sm text-pizarra">{t('Puedes consultar el estado cuando quieras en')} <a href="#consultar-radicado" className="font-medium text-naranja-700 underline-offset-2 hover:underline">{t('Consulta tu radicado')}</a>.</p>
        <button className="btn-ghost mt-5" onClick={() => { setRadicado(null); reset(defaults); }}>{t('Enviar otra solicitud')}</button>
      </div>
    );
  }
  return (
    <form
      noValidate
      className="card space-y-4 p-6 sm:p-8"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          const r = await api<{ radicado: string }>('/support/tickets', { body: v });
          setRadicado({ codigo: r.radicado, email: v.email.trim().toLowerCase() });
        } catch (err) {
          setError((err as Error).message);
        }
      })}
    >
      <div>
        <h2 className="text-xl font-semibold text-selva-900">{t('Escríbenos')}</h2>
        <p className="mt-1 text-sm text-pizarra">{t('Todos los campos son obligatorios. Respondemos dentro de los plazos de ley.')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label={t('Nombre completo')} error={e.fullName?.message}><input id="fullName" autoComplete="name" className="input" aria-invalid={!!e.fullName} {...register('fullName')} /></Field>
        <Field id="email" label={t('Correo electrónico')} error={e.email?.message}><input id="email" type="email" autoComplete="email" inputMode="email" className="input" aria-invalid={!!e.email} {...register('email')} /></Field>
      </div>
      <Field id="type" label={t('Tipo de solicitud')} error={e.type?.message}>
        <select id="type" className="input" {...register('type')}>{PQR_TYPES.map((p) => <option key={p} value={p}>{t(LABELS.pqrType[p])}</option>)}</select>
      </Field>
      <Field id="subject" label={t('Asunto')} error={e.subject?.message}><input id="subject" maxLength={160} className="input" aria-invalid={!!e.subject} {...register('subject')} /></Field>
      <Field id="message" label={t('Mensaje')} error={e.message?.message}>
        <textarea id="message" rows={5} maxLength={MAX_MENSAJE} className="input" aria-invalid={!!e.message} aria-describedby="message-contador" {...register('message')} />
      </Field>
      <p id="message-contador" className={`-mt-2 text-right text-xs ${largo > 0 && largo < MIN_MENSAJE ? 'text-naranja-700' : 'text-pizarra'}`} aria-live="polite">
        {largo < MIN_MENSAJE ? t(`${largo} / mínimo ${MIN_MENSAJE} caracteres`) : `${largo} / ${MAX_MENSAJE}`}
      </p>
      <label className="flex gap-2 text-sm text-pizarra">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-selva-700" {...register('acceptPrivacy')} />
        <span>{t('Autorizo el tratamiento de mis datos para atender esta solicitud, según la')} <Link className="underline" href="/legal/privacidad">{t('política de datos')}</Link>.</span>
      </label>
      {e.acceptPrivacy && <p className="field-error">{t(e.acceptPrivacy.message ?? '')}</p>}
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}{t('Enviar solicitud')}
      </button>
    </form>
  );
}
