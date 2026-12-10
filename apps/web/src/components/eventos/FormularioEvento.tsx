'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, eventProposalSchema, type EventProposalInput } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from '@/components/forms/Field';
import { useT } from '@/components/preferencias/Preferencias';

/** Propuesta de evento: valida con el mismo esquema que la API y queda pendiente de revisión. */
export function FormularioEvento({ destinos, nombre, correo }: { destinos: Array<{ slug: string; name: string }>; nombre?: string; correo?: string }) {
  const t = useT();
  const [enviado, setEnviado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const defaults: Partial<EventProposalInput> = { organizerName: nombre ?? '', organizerEmail: correo ?? '', destinationSlug: destinos[0]?.slug ?? '', category: 'FIESTA' };
  const { register, handleSubmit, formState, reset } = useForm<EventProposalInput>({ resolver: zodResolver(eventProposalSchema), defaultValues: defaults });
  const e = formState.errors;

  if (enviado) {
    return (
      <div className="card p-6 sm:p-8" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-selva-100 text-selva-700"><CheckCircle2 className="h-6 w-6" aria-hidden /></span>
        <h2 className="mt-4 text-xl font-semibold text-selva-900">{t('¡Recibimos tu evento!')}</h2>
        <p className="mt-2 text-sm text-pizarra">{t('Lo revisamos en un día hábil. Te avisaremos a {email} cuando esté publicado.', { email: enviado })}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/eventos" className="btn-primary">{t('Ver eventos')}</Link>
          <button type="button" className="btn-ghost" onClick={() => { setEnviado(null); reset(defaults); }}>{t('Publicar otro evento')}</button>
        </div>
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
          await api('/events/proposals', { body: v });
          setEnviado(v.organizerEmail.trim().toLowerCase());
        } catch (err) {
          setError((err as Error).message);
        }
      })}
    >
      <div>
        <h2 className="text-xl font-semibold text-selva-900">{t('Datos del evento')}</h2>
        <p className="mt-1 text-sm text-pizarra">{t('Los campos opcionales están marcados. La hora es la de Colombia.')}</p>
      </div>
      <Field id="title" label={t('Nombre del evento')} error={e.title?.message}><input id="title" maxLength={140} className="input" aria-invalid={!!e.title} {...register('title')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="destinationSlug" label={t('Municipio')} error={e.destinationSlug?.message}>
          <select id="destinationSlug" className="input" {...register('destinationSlug')}>{destinos.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select>
        </Field>
        <Field id="category" label={t('Tipo de evento')} error={e.category?.message}>
          <select id="category" className="input" {...register('category')}>{EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{t(EVENT_CATEGORY_LABELS[c])}</option>)}</select>
        </Field>
        <Field id="startsAt" label={t('Empieza')} error={e.startsAt?.message}><input id="startsAt" type="datetime-local" className="input" aria-invalid={!!e.startsAt} {...register('startsAt')} /></Field>
        <Field id="endsAt" label={t('Termina (opcional)')} error={e.endsAt?.message}><input id="endsAt" type="datetime-local" className="input" aria-invalid={!!e.endsAt} {...register('endsAt')} /></Field>
        <Field id="venue" label={t('Lugar')} error={e.venue?.message} hint={t('Ej.: Parque principal, coliseo, finca…')}><input id="venue" maxLength={160} className="input" aria-invalid={!!e.venue} {...register('venue')} /></Field>
        <Field id="address" label={t('Dirección o referencia (opcional)')} error={e.address?.message}><input id="address" maxLength={200} className="input" {...register('address')} /></Field>
        <Field id="priceInfo" label={t('Entrada (opcional)')} error={e.priceInfo?.message} hint={t('Ej.: Entrada libre, $20.000')}><input id="priceInfo" maxLength={80} className="input" {...register('priceInfo')} /></Field>
        <Field id="website" label={t('Página o red social (opcional)')} error={e.website?.message}><input id="website" type="url" inputMode="url" placeholder="https://" maxLength={200} className="input" {...register('website')} /></Field>
      </div>
      <Field id="description" label={t('Descripción')} error={e.description?.message} hint={t('Qué va a pasar, para quién es, qué llevar. Mínimo 30 caracteres.')}>
        <textarea id="description" rows={5} maxLength={3000} className="input" aria-invalid={!!e.description} {...register('description')} />
      </Field>
      <h2 className="pt-2 text-lg font-semibold text-selva-900">{t('Quién organiza')}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="organizerName" label={t('Organizador')} error={e.organizerName?.message}><input id="organizerName" autoComplete="organization" className="input" aria-invalid={!!e.organizerName} {...register('organizerName')} /></Field>
        <Field id="organizerEmail" label={t('Correo electrónico')} error={e.organizerEmail?.message}><input id="organizerEmail" type="email" autoComplete="email" className="input" aria-invalid={!!e.organizerEmail} {...register('organizerEmail')} /></Field>
        <Field id="organizerPhone" label={t('WhatsApp')} error={e.organizerPhone?.message}><input id="organizerPhone" type="tel" inputMode="tel" autoComplete="tel" placeholder="300 123 4567" className="input" aria-invalid={!!e.organizerPhone} {...register('organizerPhone')} /></Field>
      </div>
      <p className="text-xs text-pizarra">{t('El WhatsApp se muestra en el evento para que los interesados te escriban. El correo no se publica.')}</p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" {...register('acceptTerms')} />
        <span>{t('Confirmo que el evento es real, que tengo permiso para publicarlo y acepto los')} <Link href="/legal/terminos" target="_blank" className="underline">{t('términos y condiciones')}</Link> {t('y la')} <Link href="/legal/privacidad" target="_blank" className="underline">{t('política de datos')}</Link>.</span>
      </label>
      {e.acceptTerms?.message && <p className="text-sm text-coral-600">{e.acceptTerms.message}</p>}
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary w-full py-3" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}{t('Enviar para revisión')}
      </button>
    </form>
  );
}
