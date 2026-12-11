import Link from 'next/link';
import { getIdioma } from '@/lib/i18n/server';
import { getTr } from '@/lib/i18n/server';
import { MapPin, Star, Ticket } from 'lucide-react';
import { EVENT_CATEGORY_LABELS, EVENT_CATEGORY_LABELS_EN } from '@travelcol/contracts';
import type { EventPublic } from '@/lib/types';
import { diaEvento, horaEvento, mesEvento } from './util';

export async function TarjetaEvento({ evento: e }: { evento: EventPublic }) {
  const tr = await getTr();
  const idioma = await getIdioma();
  return (
    <Link href={`/eventos/${e.slug}`} className={`card group flex min-w-0 gap-4 p-4 transition hover:-translate-y-1 hover:shadow-suave hover:ring-1 hover:ring-naranja-400${e.featured ? ' ring-2 ring-naranja-400' : ''}`} data-testid="tarjeta-evento">
      <span className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-naranja-500 py-2 text-tinta" aria-hidden>
        <span className="text-2xl leading-none font-bold">{diaEvento(e.startsAt)}</span>
        <span className="text-xs font-semibold uppercase">{mesEvento(e.startsAt, idioma)}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-xs">
          {e.featured && <span className="inline-flex items-center gap-1 rounded-full bg-naranja-500 px-2 py-0.5 font-bold text-tinta" data-testid="evento-destacado"><Star className="h-3 w-3" aria-hidden />{tr('Destacado', 'Featured')}</span>}
          <span className="rounded-full bg-anil-100 px-2 py-0.5 font-semibold text-anil-700">{tr(EVENT_CATEGORY_LABELS[e.category], EVENT_CATEGORY_LABELS_EN[e.category])}</span>
          {e.tickets && <span className="rounded-full bg-selva-100 px-2 py-0.5 font-semibold text-selva-800" data-testid="evento-con-entradas">{tr('Entradas en línea', 'Tickets online')}</span>}
          {e.isDemo && <span className="rounded-full bg-anil-600 px-2 py-0.5 font-bold text-white">DEMO</span>}
          <span className="text-pizarra">{horaEvento(e.startsAt, idioma)}</span>
        </span>
        <span className="mt-1 block font-semibold text-selva-900 group-hover:text-naranja-700">{e.title}</span>
        <span className="mt-1 flex items-center gap-1 text-sm text-pizarra"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /><span className="truncate">{e.venue} · {e.destination.name}</span></span>
        {e.priceText && <span className="mt-0.5 flex items-center gap-1 text-xs text-selva-700"><Ticket className="h-3.5 w-3.5" aria-hidden />{e.priceText}</span>}
      </span>
    </Link>
  );
}
