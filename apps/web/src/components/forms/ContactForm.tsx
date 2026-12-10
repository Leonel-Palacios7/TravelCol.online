'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Copy, Loader2 } from 'lucide-react';
import { contactSchema, PQR_TYPES, type ContactInput, type PqrType } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { formatFechaCivil } from '@/lib/format';
import { Field, FormAlert } from './Field';
import { useT, useTr } from '@/lib/i18n/cliente';
import type { Diccionario } from '@/lib/i18n/diccionario';

const CAMPOS = ['fullName', 'email', 'phone', 'type', 'subject', 'message', 'acceptPrivacy'] as const;

/** Mensaje claro para cada tipo de fallo (sin conexión, demasiados intentos, servidor caído). */
export function mensajeError(err: unknown, correo: string, t?: Diccionario['contacto']) {
  if (err instanceof ClientApiError) {
    if (err.status === 0) return t ? t.sinConexion(correo) : `No hay conexión con TravelCol. Revisa tu internet e inténtalo de nuevo, o escríbenos a ${correo}.`;
    if (err.status === 429) return t?.muchos ?? 'Enviaste varias solicitudes seguidas. Espera un minuto e inténtalo de nuevo.';
    if (err.status >= 500) return t ? t.servidor(correo) : `Tuvimos un problema al recibir tu solicitud. Inténtalo en unos minutos o escríbenos a ${correo}.`;
    return err.message;
  }
  return t?.noEnviada ?? 'No fue posible enviar tu solicitud.';
}

export function ContactForm({ initialType, correo, prellenado }: { initialType?: string; correo: string; prellenado?: { fullName: string; email: string; phone: string } }) {
  const [hecho, setHecho] = useState<{ radicado: string; dueDate: string } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const t = useT().contacto;
  const tr = useTr();
  const [error, setError] = useState<string | null>(null);
  const type = (PQR_TYPES as readonly string[]).includes(initialType ?? '') ? (initialType as PqrType) : 'PETICION';
  const { register, handleSubmit, formState, reset, control, setError: setFieldError, setFocus } = useForm<ContactInput>({ resolver: zodResolver(contactSchema), defaultValues: { type, ...prellenado } });
  const largo = (useWatch({ control, name: 'message' }) ?? '').length;
  const e = formState.errors;

  if (hecho) {
    return (
      <div className="card space-y-4 p-8" data-testid="pqr-radicado">
        <p className="flex items-center gap-2 text-lg font-semibold text-selva-900"><CheckCircle2 className="h-6 w-6 text-selva-600" aria-hidden />{t.recibimos}</p>
        <div className="rounded-2xl bg-naranja-50 p-5 ring-1 ring-naranja-200">
          <p className="text-sm text-pizarra">{t.tuRadicado}</p>
          <p className="flex items-center gap-3 font-mono text-2xl font-bold tracking-wide text-selva-900">
            {hecho.radicado}
            <button
              type="button"
              className="rounded-full p-1.5 text-pizarra hover:bg-white hover:text-naranja-700"
              aria-label={t.copiar}
              onClick={() => void navigator.clipboard?.writeText(hecho.radicado).then(() => setCopiado(true))}
            >
              <Copy className="h-4 w-4" aria-hidden />
            </button>
            {copiado && <span className="text-xs font-normal text-selva-700" role="status">{t.copiado}</span>}
          </p>
          <p className="mt-2 text-sm text-tinta">{t.plazoRespuestaA} <strong>{formatFechaCivil(hecho.dueDate, tr.idioma)}</strong> {t.plazoRespuestaB}</p>
        </div>
        <p className="text-sm text-pizarra">{t.guardaRadicado}</p>
        <button className="btn-ghost" onClick={() => { setHecho(null); setCopiado(false); reset({ type, ...prellenado }); }}>{t.otra}</button>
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
          const r = await api<{ radicado: string; dueDate: string }>('/support/tickets', { body: v });
          setHecho(r);
        } catch (err) {
          // Errores por campo que devuelve la API: se muestran junto a cada campo.
          if (err instanceof ClientApiError && err.fieldErrors.length) {
            let primero: (typeof CAMPOS)[number] | null = null;
            for (const fe of err.fieldErrors) {
              const campo = CAMPOS.find((c) => fe.path === c || fe.path.endsWith(`.${c}`));
              if (campo) {
                setFieldError(campo, { message: fe.message });
                primero ??= campo;
              }
            }
            if (primero) {
              setFocus(primero);
              return;
            }
          }
          setError(mensajeError(err, correo, t));
        }
      })}
    >
      <h2 className="text-xl font-semibold text-selva-900">{t.formTitulo}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label={t.nombre} error={e.fullName?.message}><input id="fullName" autoComplete="name" className="input" aria-invalid={!!e.fullName} {...register('fullName')} /></Field>
        <Field id="email" label={t.correo} error={e.email?.message}><input id="email" type="email" autoComplete="email" className="input" aria-invalid={!!e.email} {...register('email')} /></Field>
        <Field id="phone" label={t.celular} error={e.phone?.message} hint={t.celularAyuda}>
          <input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="300 123 4567" required aria-required="true" className="input" aria-invalid={!!e.phone} {...register('phone')} />
        </Field>
        <Field id="type" label={t.tipo} error={e.type?.message}>
          <select id="type" className="input" {...register('type')}>{PQR_TYPES.map((k) => <option key={k} value={k}>{t.tipos[k]}</option>)}</select>
        </Field>
      </div>
      <Field id="subject" label={t.asunto} error={e.subject?.message}><input id="subject" className="input" maxLength={160} aria-invalid={!!e.subject} {...register('subject')} /></Field>
      <Field id="message" label={t.mensaje} error={e.message?.message} hint={t.mensajeAyuda}>
        <textarea id="message" rows={5} maxLength={4000} className="input" aria-invalid={!!e.message} aria-describedby={`message-contador ${e.message ? 'message-error' : 'message-hint'}`} {...register('message')} />
        <p id="message-contador" className={`mt-1 text-right text-xs ${largo < 20 ? 'text-pizarra' : 'text-selva-700'}`} aria-live="polite" data-testid="contador-mensaje">
          {largo < 20 ? t.minimo(largo) : `${largo}/4000`}
        </p>
      </Field>
      <label className="flex gap-2 text-sm text-pizarra">
        <input type="checkbox" className="mt-1" {...register('acceptPrivacy')} />
        <span>{t.autorizoA} <Link className="underline" href="/legal/privacidad">{t.politica}</Link>.</span>
      </label>
      {e.acceptPrivacy && <p className="field-error">{e.acceptPrivacy.message}</p>}
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary" disabled={formState.isSubmitting}>{formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{t.enviar}</button>
    </form>
  );
}
