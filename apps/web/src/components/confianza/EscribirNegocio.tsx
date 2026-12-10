'use client';

import Link from 'next/link';
import { useIdioma } from '@/lib/i18n/cliente';
import { useTr } from '@/lib/i18n/cliente';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MessageSquareText, Send } from 'lucide-react';
import { MESSAGE_MAX, responseTimeLabel } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';

/**
 * "Escribir al negocio" dentro de TravelCol: la conversación queda en Mi cuenta → Mensajes,
 * con aviso al negocio. Sin sesión lleva a iniciar sesión y vuelve a la ficha.
 */
export function EscribirNegocio({ businessId, nombre, loggedIn, next, responseMinutes, responseRate }: {
  businessId: string; nombre: string; loggedIn: boolean; next: string; responseMinutes: number | null; responseRate: number | null;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const tr = useTr();
  const idioma = useIdioma();
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [existente, setExistente] = useState<string | null>(null);
  const tiempo = responseTimeLabel(responseMinutes, idioma);

  useEffect(() => {
    if (!loggedIn) return;
    let vivo = true;
    api<{ id: string | null }>(`/businesses/${businessId}/conversation`).then((r) => { if (vivo) setExistente(r.id); }).catch(() => {});
    return () => { vivo = false; };
  }, [businessId, loggedIn]);

  const pie = (tiempo || responseRate != null) && (
    <p className="text-xs text-pizarra">
      {tiempo}{tiempo && responseRate != null ? ' · ' : ''}{responseRate != null ? tr(`Responde el ${responseRate} % de los mensajes`, `Replies to ${responseRate}% of messages`) : ''}
    </p>
  );

  if (!loggedIn) {
    return (
      <div className="space-y-1.5">
        <Link href={`/ingresar?next=${encodeURIComponent(next)}`} className="btn-ghost w-full"><MessageSquareText className="h-4 w-4" aria-hidden />{tr('Enviar mensaje', 'Send message')}</Link>
        {pie}
      </div>
    );
  }
  if (existente && !abierto) {
    return (
      <div className="space-y-1.5">
        <Link href={`/cuenta/mensajes/${existente}`} className="btn-ghost w-full"><MessageSquareText className="h-4 w-4" aria-hidden />{tr('Ver tu conversación', 'See your conversation')}</Link>
        {pie}
      </div>
    );
  }
  if (!abierto) {
    return (
      <div className="space-y-1.5">
        <button type="button" onClick={() => setAbierto(true)} className="btn-ghost w-full"><MessageSquareText className="h-4 w-4" aria-hidden />{tr('Enviar mensaje', 'Send message')}</button>
        {pie}
      </div>
    );
  }
  return (
    <form
      className="space-y-2 rounded-xl bg-arena p-3 ring-1 ring-selva-900/10"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        if (!texto.trim()) return setError(tr("Escribe tu mensaje", "Write your message"));
        setEnviando(true);
        try {
          const r = await api<{ conversationId: string }>(`/businesses/${businessId}/messages`, { body: { body: texto } });
          router.push(`/cuenta/mensajes/${r.conversationId}`);
        } catch (err) {
          setError(err instanceof ClientApiError ? err.message : tr("No pudimos enviar tu mensaje", "We couldn’t send your message"));
          setEnviando(false);
        }
      }}
    >
      <label htmlFor="msg-negocio" className="label">{tr(`Mensaje para ${nombre}`, `Message to ${nombre}`)}</label>
      <textarea
        id="msg-negocio"
        autoFocus
        className="input min-h-24"
        maxLength={MESSAGE_MAX}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={tr("Hola, ¿tienen disponibilidad para el sábado? ¿Hacen domicilios?", "Hi, do you have availability on Saturday? Do you deliver?")}
      />
      <p className="text-xs text-pizarra">{tr("No compartas contraseñas ni datos de tarjetas. Los pagos seguros se hacen dentro de TravelCol.", "Don’t share passwords or card details. Secure payments are made inside TravelCol.")}</p>
      {error && <p role="alert" className="text-sm text-coral-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1" disabled={enviando}>
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}Enviar
        </button>
        <button type="button" className="btn-ghost" onClick={() => setAbierto(false)}>{tr("Cancelar", "Cancel")}</button>
      </div>
    </form>
  );
}
