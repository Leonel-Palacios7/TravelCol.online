'use client';
import { useT } from '@/components/preferencias/Preferencias';

import Link from 'next/link';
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
  const t = useT();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [existente, setExistente] = useState<string | null>(null);
  const tiempo = responseTimeLabel(responseMinutes);

  useEffect(() => {
    if (!loggedIn) return;
    let vivo = true;
    api<{ id: string | null }>(`/businesses/${businessId}/conversation`).then((r) => { if (vivo) setExistente(r.id); }).catch(() => {});
    return () => { vivo = false; };
  }, [businessId, loggedIn]);

  const pie = (tiempo || responseRate != null) && (
    <p className="text-xs text-pizarra">
      {tiempo}{tiempo && responseRate != null ? ' · ' : ''}{responseRate != null ? `Responde el ${responseRate} % de los mensajes` : ''}
    </p>
  );

  if (!loggedIn) {
    return (
      <div className="space-y-1.5">
        <Link href={`/ingresar?next=${encodeURIComponent(next)}`} className="btn-ghost w-full"><MessageSquareText className="h-4 w-4" aria-hidden />{t('Enviar mensaje')}</Link>
        {pie}
      </div>
    );
  }
  if (existente && !abierto) {
    return (
      <div className="space-y-1.5">
        <Link href={`/cuenta/mensajes/${existente}`} className="btn-ghost w-full"><MessageSquareText className="h-4 w-4" aria-hidden />{t('Ver tu conversación')}</Link>
        {pie}
      </div>
    );
  }
  if (!abierto) {
    return (
      <div className="space-y-1.5">
        <button type="button" onClick={() => setAbierto(true)} className="btn-ghost w-full"><MessageSquareText className="h-4 w-4" aria-hidden />{t('Enviar mensaje')}</button>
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
        if (!texto.trim()) return setError(t('Escribe tu mensaje'));
        setEnviando(true);
        try {
          const r = await api<{ conversationId: string }>(`/businesses/${businessId}/messages`, { body: { body: texto } });
          router.push(`/cuenta/mensajes/${r.conversationId}`);
        } catch (err) {
          setError(err instanceof ClientApiError ? err.message : t('No pudimos enviar tu mensaje'));
          setEnviando(false);
        }
      }}
    >
      <label htmlFor="msg-negocio" className="label">{t('Mensaje para')} {nombre}</label>
      <textarea
        id="msg-negocio"
        autoFocus
        className="input min-h-24"
        maxLength={MESSAGE_MAX}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={t('Hola, ¿tienen disponibilidad para el sábado? ¿Hacen domicilios?')}
      />
      <p className="text-xs text-pizarra">{t('No compartas contraseñas ni datos de tarjetas. Los pagos seguros se hacen dentro de TravelCol.')}</p>
      {error && <p role="alert" className="text-sm text-coral-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1" disabled={enviando}>
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}Enviar
        </button>
        <button type="button" className="btn-ghost" onClick={() => setAbierto(false)}>{t('Cancelar')}</button>
      </div>
    </form>
  );
}
