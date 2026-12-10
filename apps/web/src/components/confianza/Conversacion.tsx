'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/cliente';
import { Fragment, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Ban, BedDouble, Loader2, Send } from 'lucide-react';
import { MESSAGE_MAX, responseTimeLabel } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import type { ChatMessage, ConversationDetail } from '@/lib/types';
import { cn } from '@/lib/cn';
import { SelloVerificado } from './SelloVerificado';
import { refrescarNoLeidos } from './mensajesNoLeidos';

const TZ = 'America/Bogota';
const loc = (idioma: 'es' | 'en') => (idioma === 'en' ? 'en-US' : 'es-CO');
const dia = (iso: string, idioma: 'es' | 'en') => new Intl.DateTimeFormat(loc(idioma), { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(new Date(iso));
const hora = (iso: string, idioma: 'es' | 'en') => new Intl.DateTimeFormat(loc(idioma), { hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(new Date(iso));
const POLL_MS = 10_000;

/** Hilo de mensajes con respuesta, actualización periódica y bloqueo (dueño). El texto nunca se interpreta como HTML. */
export function Conversacion({ inicial }: { inicial: ConversationDetail }) {
  const tr = useTr();
  const [data, setData] = useState(inicial);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const fin = useRef<HTMLDivElement>(null);
  const esNegocio = data.role === 'negocio';
  const tiempo = responseTimeLabel(data.business.responseMinutes);

  // Al abrir ya quedó leída en el servidor: actualiza el contador del menú y consulta mensajes nuevos.
  useEffect(() => {
    refrescarNoLeidos();
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      api<ConversationDetail>(`/me/conversations/${inicial.id}`)
        .then((d) => setData((prev) => (d.messages.length !== prev.messages.length || d.blocked !== prev.blocked ? d : prev)))
        .catch(() => {});
    }, POLL_MS);
    return () => clearInterval(t);
  }, [inicial.id]);

  const total = data.messages.length;
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }); }, [total]);

  const enviar = async () => {
    const body = texto.trim();
    if (!body) return;
    setError(null);
    setEnviando(true);
    try {
      const r = await api<{ message: ChatMessage }>(`/me/conversations/${data.id}/messages`, { body: { body } });
      setData((d) => ({ ...d, messages: [...d.messages, r.message] }));
      setTexto('');
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : tr("No se pudo enviar el mensaje", "The message couldn’t be sent"));
    } finally {
      setEnviando(false);
    }
  };

  const bloquear = async (blocked: boolean) => {
    setError(null);
    try {
      await api(`/me/conversations/${data.id}/block`, { method: 'PUT', body: { blocked } });
      setData((d) => ({ ...d, blocked }));
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : tr("No se pudo actualizar", "It couldn’t be updated"));
    }
  };

  return (
    <section className="flex h-[calc(100dvh-12rem)] min-h-[28rem] flex-col overflow-hidden rounded-xl2 bg-white shadow-tarjeta" aria-label={tr(`Conversación con ${data.counterpart}`, `Conversation with ${data.counterpart}`)}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-selva-900/10 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-lg font-bold text-selva-900">
            {data.counterpart}
            {!esNegocio && data.business.verified && <SelloVerificado />}
          </h1>
          <p className="text-xs text-pizarra">
            {esNegocio ? <>{tr("Viajero que escribió a", "Traveler who wrote to")} <Link href={`/negocios/${data.business.slug}`} className="underline">{data.business.name}</Link></> : <><Link href={`/negocios/${data.business.slug}`} className="underline">{data.business.categoryName}</Link>{tiempo ? ` · ${tiempo}` : ''}</>}
          </p>
        </div>
        {esNegocio && (
          <button type="button" onClick={() => void bloquear(!data.blocked)} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold', data.blocked ? 'bg-selva-50 text-selva-900' : 'text-coral-600 hover:bg-coral-100')}>
            <Ban className="h-3.5 w-3.5" aria-hidden />{data.blocked ? 'Desbloquear' : 'Bloquear'}
          </button>
        )}
      </header>

      {esNegocio && data.stays.length > 0 && (
        <p className="flex items-center gap-2 border-b border-selva-900/5 bg-selva-50 px-4 py-2 text-xs text-selva-900">
          <BedDouble className="h-4 w-4" aria-hidden />
          {tr("Reservas con tu hospedaje:", "Bookings at your lodging:")} {data.stays.map((s) => `${s.code} (${s.checkIn} a ${s.checkOut})`).join(', ')}
        </p>
      )}

      <ol className="flex-1 space-y-2 overflow-y-auto bg-arena/40 px-4 py-4" aria-live="polite" data-testid="mensajes">
        {data.messages.map((m, i) => {
          const nuevoDia = i === 0 || dia(m.createdAt, tr.idioma) !== dia(data.messages[i - 1]!.createdAt, tr.idioma);
          return (
            <Fragment key={m.id}>
              {nuevoDia && <li className="py-2 text-center text-[11px] font-semibold tracking-wide text-pizarra uppercase">{dia(m.createdAt, tr.idioma)}</li>}
              <li className={cn('flex', m.mine ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%]', m.mine ? 'rounded-br-md bg-naranja-500 text-tinta' : 'rounded-bl-md bg-white text-tinta')}>
                  <p className="break-words whitespace-pre-line">{m.body}</p>
                  {m.hasLink && !m.mine && (
                    <p className="mt-1.5 flex items-start gap-1 rounded-lg bg-miel-100 px-2 py-1 text-[11px] text-tinta">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />{tr("Tiene un enlace. No ingreses contraseñas ni pagues por fuera de TravelCol.", "It contains a link. Don’t enter passwords or pay outside TravelCol.")}
                    </p>
                  )}
                  <p className={cn('mt-0.5 text-right text-[10px]', m.mine ? 'text-tinta/70' : 'text-pizarra')}>{hora(m.createdAt, tr.idioma)}</p>
                </div>
              </li>
            </Fragment>
          );
        })}
        <div ref={fin} />
      </ol>

      {data.blocked && !esNegocio ? (
        <p className="border-t border-selva-900/10 px-4 py-3 text-sm text-pizarra">{tr("Este negocio no recibe más mensajes en esta conversación. Puedes llamarlo o escribirle por WhatsApp desde su ficha.", "This business no longer receives messages in this conversation. You can call it or message it on WhatsApp from its page.")}</p>
      ) : (
        <form
          className="border-t border-selva-900/10 p-3"
          onSubmit={(e) => { e.preventDefault(); void enviar(); }}
        >
          <label htmlFor="respuesta" className="sr-only">{tr("Escribe un mensaje", "Write a message")}</label>
          <div className="flex items-end gap-2">
            <textarea
              id="respuesta"
              rows={1}
              className="input max-h-40 min-h-11 flex-1 resize-y"
              maxLength={MESSAGE_MAX}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void enviar(); } }}
              placeholder={esNegocio && data.blocked ? 'Bloqueaste a este viajero; aún puedes escribirle.' : tr("Escribe un mensaje…", "Write a message…")}
            />
            <button type="submit" className="btn-primary h-11 px-4" disabled={enviando || !texto.trim()} aria-label={tr("Enviar", "Send")}>
              {enviando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            </button>
          </div>
          {error && <p role="alert" className="mt-1 text-sm text-coral-600">{error}</p>}
          <p className="mt-1 text-[11px] text-pizarra">{tr("Enter envía · Mayús + Enter salta de línea. Por seguridad, nunca compartas claves ni datos de tarjetas.", "Enter sends · Shift + Enter adds a line. For your safety, never share passwords or card details.")}</p>
        </form>
      )}
    </section>
  );
}
