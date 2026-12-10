'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Search } from 'lucide-react';
import { LABELS, ticketLookupSchema, type PqrType, type TicketLookupInput } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from './Field';
import { useT } from '@/components/preferencias/Preferencias';
import { useIdioma } from '@/components/preferencias/Preferencias';
import { LOCALE, type Idioma } from '@/lib/i18n/core';

interface Estado {
  radicado: string;
  type: PqrType;
  subject: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
  response: string | null;
  createdAt: string;
  closedAt: string | null;
}

const ESTADO: Record<Estado['status'], { texto: string; clase: string }> = {
  OPEN: { texto: 'Recibida', clase: 'bg-miel-100 text-tinta' },
  IN_PROGRESS: { texto: 'En gestión', clase: 'bg-anil-100 text-selva-900' },
  CLOSED: { texto: 'Respondida', clase: 'bg-selva-100 text-selva-800' },
};

const fechaEn = (idioma: Idioma) => (s: string) => new Intl.DateTimeFormat(LOCALE[idioma], { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date(s));

/** Consulta del estado de un radicado con el número y el correo con que se radicó. */
export function ConsultarRadicado() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const fecha = fechaEn(useIdioma());
  const { register, handleSubmit, formState } = useForm<TicketLookupInput>({ resolver: zodResolver(ticketLookupSchema) });
  const e = formState.errors;

  return (
    <section id="consultar-radicado" className="card scroll-mt-24 p-6 sm:p-8" aria-labelledby="consultar-titulo">
      <h2 id="consultar-titulo" className="text-xl font-semibold text-selva-900">{t('Consulta tu radicado')}</h2>
      <p className="mt-1 text-sm text-pizarra">{t('Escribe el número que te dimos y el correo con el que radicaste.')}</p>
      <form
        noValidate
        className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
        onSubmit={handleSubmit(async (v) => {
          setError(null);
          setEstado(null);
          try {
            setEstado(await api<Estado>('/support/tickets/lookup', { body: v }));
          } catch (err) {
            setError((err as Error).message);
          }
        })}
      >
        <Field id="lookup-radicado" label={t('Radicado')} error={e.radicado?.message}>
          <input id="lookup-radicado" placeholder={t('PQR-XXXXXXXX')} autoCapitalize="characters" className="input font-mono uppercase" aria-invalid={!!e.radicado} {...register('radicado')} />
        </Field>
        <Field id="lookup-email" label={t('Correo electrónico')} error={e.email?.message}>
          <input id="lookup-email" type="email" autoComplete="email" className="input" aria-invalid={!!e.email} {...register('email')} />
        </Field>
        <button type="submit" className="btn-primary sm:mt-[1.85rem]" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}{t('Consultar')}
        </button>
      </form>
      {error && <div className="mt-4"><FormAlert>{error}</FormAlert></div>}
      {estado && (
        <div className="mt-5 rounded-2xl bg-crema p-5 ring-1 ring-selva-900/5" role="status">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono font-bold text-selva-900">{estado.radicado}</p>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ESTADO[estado.status].clase}`}>{t(ESTADO[estado.status].texto)}</span>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-pizarra">{t('Tipo')}</dt><dd className="font-medium">{t(LABELS.pqrType[estado.type])}</dd></div>
            <div><dt className="text-pizarra">{t('Radicada el')}</dt><dd className="font-medium">{fecha(estado.createdAt)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-pizarra">{t('Asunto')}</dt><dd className="font-medium">{estado.subject}</dd></div>
          </dl>
          {estado.response && (
            <div className="mt-4 rounded-xl bg-white p-4 text-sm">
              <p className="font-semibold text-selva-900">{t('Nuestra respuesta')}{estado.closedAt ? ` · ${fecha(estado.closedAt)}` : ''}</p>
              <p className="mt-1 whitespace-pre-line text-tinta">{estado.response}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
