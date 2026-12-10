import Link from 'next/link';
import { MessagesSquare } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { ConversationRow, MyBusiness, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { Foto } from '@/components/ui/Foto';
import { fotoNegocio } from '@/lib/fotos';
import { cn } from '@/lib/cn';

export const metadata = { title: 'Mensajes' };

const cuando = (iso: string, idioma: 'es' | 'en') => {
  const d = new Date(iso);
  const hoy = new Date().toLocaleDateString('es-CO', { timeZone: 'America/Bogota' }) === d.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });
  return new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', hoy ? { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' } : { day: 'numeric', month: 'short', timeZone: 'America/Bogota' }).format(d);
};

/** Bandeja: conversaciones con negocios (como viajero) y, si tiene negocios, las que le escriben a ellos. */
export default async function MensajesPage({ searchParams }: { searchParams: Promise<{ como?: string; page?: string }> }) {
  const tr = await getTr();
  await requireSession('/cuenta/mensajes');
  const sp = await searchParams;
  const negocios = await apiGet<MyBusiness[]>('/me/businesses').catch(() => [] as MyBusiness[]);
  const como = sp.como === 'negocio' && negocios.length ? 'negocio' : 'viajero';
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await apiGet<Paged<ConversationRow>>(`/me/conversations?como=${como}&page=${page}`);

  return (
    <>
      <PanelTitle title={tr("Mensajes", "Messages")}>
        {como === 'viajero'
          ? tr('Tus conversaciones con los negocios del directorio. Escríbeles desde la ficha de cada negocio con «Enviar mensaje».', 'Your conversations with directory businesses. Write to them from each business page with “Send message”.')
          : tr("Lo que los viajeros les escriben a tus negocios. Responder rápido mejora el tiempo de respuesta que ven en tu ficha.", "What travelers write to your businesses. Replying quickly improves the response time shown on your page.")}
      </PanelTitle>
      {negocios.length > 0 && (
        <StatusTabs basePath="/cuenta/mensajes" param="como" current={como === 'negocio' ? 'negocio' : ''} options={[{ label: tr("Como viajero", "As a traveler") }, { value: 'negocio', label: tr("Mis negocios", "My businesses") }]} />
      )}
      {data.items.length ? (
        <ul className="divide-y divide-selva-900/5 overflow-hidden rounded-xl2 bg-white shadow-tarjeta" data-testid="bandeja">
          {data.items.map((c) => (
            <li key={c.id}>
              <Link href={`/cuenta/mensajes/${c.id}`} className={cn('flex items-center gap-3 p-4 transition hover:bg-arena', c.unread && 'bg-naranja-50/60')}>
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                  <Foto foto={fotoNegocio(c.business.categorySlug)} sizes="48px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cn('truncate text-selva-900', c.unread ? 'font-bold' : 'font-semibold')}>{c.title}</span>
                    <span className="shrink-0 text-xs text-pizarra">{cuando(c.lastMessageAt, tr.idioma)}</span>
                  </span>
                  <span className="block truncate text-xs text-pizarra">{c.subtitle}{c.blocked ? ' · Bloqueada' : ''}</span>
                  <span className={cn('mt-0.5 block truncate text-sm', c.unread ? 'font-medium text-tinta' : 'text-pizarra')}>{c.preview}</span>
                </span>
                {c.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-coral-600" aria-label={tr("Sin leer", "Unread")} />}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={tr("Aún no tienes mensajes", "You don’t have messages yet")}
          action={como === 'viajero' ? <Link href="/negocios" className="btn-primary"><MessagesSquare className="h-4 w-4" aria-hidden />{tr("Explorar comercios", "Explore businesses")}</Link> : undefined}
        >
          {como === 'viajero' ? 'Pregunta por domicilios, horarios o disponibilidad directamente a los negocios.' : tr("Cuando un viajero escriba a tus negocios, verás la conversación aquí y te avisaremos.", "When a traveler writes to your businesses, you’ll see the conversation here and we’ll notify you.")}
        </EmptyState>
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/cuenta/mensajes" params={{ como: como === 'negocio' ? 'negocio' : undefined }} />
    </>
  );
}
