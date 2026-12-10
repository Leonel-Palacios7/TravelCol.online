import Link from 'next/link';
import { MessagesSquare } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { ConversationRow, MyBusiness, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { Foto } from '@/components/ui/Foto';
import { fotoNegocio } from '@/lib/fotos';
import { cn } from '@/lib/cn';

import { getT } from '@/lib/i18n/server';
export const metadata = { title: 'Mensajes' };

const cuando = (iso: string) => {
  const d = new Date(iso);
  const hoy = new Date().toLocaleDateString('es-CO', { timeZone: 'America/Bogota' }) === d.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });
  return new Intl.DateTimeFormat('es-CO', hoy ? { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' } : { day: 'numeric', month: 'short', timeZone: 'America/Bogota' }).format(d);
};

/** Bandeja: conversaciones con negocios (como viajero) y, si tiene negocios, las que le escriben a ellos. */
export default async function MensajesPage({ searchParams }: { searchParams: Promise<{ como?: string; page?: string }> }) {
  const t = await getT();
  await requireSession('/cuenta/mensajes');
  const sp = await searchParams;
  const negocios = await apiGet<MyBusiness[]>('/me/businesses').catch(() => [] as MyBusiness[]);
  const como = sp.como === 'negocio' && negocios.length ? 'negocio' : 'viajero';
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await apiGet<Paged<ConversationRow>>(`/me/conversations?como=${como}&page=${page}`);

  return (
    <>
      <PanelTitle title={t('Mensajes')}>
        {t(como === 'viajero'
          ? 'Tus conversaciones con los negocios del directorio. Escríbeles desde la ficha de cada negocio con «Enviar mensaje».'
          : 'Lo que los viajeros les escriben a tus negocios. Responder rápido mejora el tiempo de respuesta que ven en tu ficha.')}
      </PanelTitle>
      {negocios.length > 0 && (
        <StatusTabs basePath="/cuenta/mensajes" param="como" current={como === 'negocio' ? 'negocio' : ''} options={[{ label: 'Como viajero' }, { value: 'negocio', label: 'Mis negocios' }]} />
      )}
      {data.items.length ? (
        <ul className="divide-y divide-selva-900/5 overflow-hidden rounded-xl2 bg-white shadow-tarjeta" data-testid="bandeja">
          {data.items.map((c) => (
            <li key={c.id}>
              <Link href={`/cuenta/mensajes/${c.id}`} className={cn('flex items-center gap-3 p-4 transition hover:bg-arena', c.unread && 'bg-naranja-50/60')}>
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                  <Foto foto={fotoNegocio(c.business.categorySlug, c.business.slug)} sizes="48px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cn('truncate text-selva-900', c.unread ? 'font-bold' : 'font-semibold')}>{c.title}</span>
                    <span className="shrink-0 text-xs text-pizarra">{cuando(c.lastMessageAt)}</span>
                  </span>
                  <span className="block truncate text-xs text-pizarra">{c.subtitle}{c.blocked ? ' · Bloqueada' : ''}</span>
                  <span className={cn('mt-0.5 block truncate text-sm', c.unread ? 'font-medium text-tinta' : 'text-pizarra')}>{c.preview}</span>
                </span>
                {c.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-coral-600" aria-label={t('Sin leer')} />}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={t('Aún no tienes mensajes')}
          action={como === 'viajero' ? <Link href="/negocios" className="btn-primary"><MessagesSquare className="h-4 w-4" aria-hidden />Explorar comercios</Link> : undefined}
        >
          {como === 'viajero' ? t('Pregunta por domicilios, horarios o disponibilidad directamente a los negocios.') : t('Cuando un viajero escriba a tus negocios, verás la conversación aquí y te avisaremos.')}
        </EmptyState>
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/cuenta/mensajes" params={{ como: como === 'negocio' ? 'negocio' : undefined }} />
    </>
  );
}
