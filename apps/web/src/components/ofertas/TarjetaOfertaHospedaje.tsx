import Link from 'next/link';
import { getIdioma, getTr } from '@/lib/i18n/server';
import { BedDouble, MapPin, Users } from 'lucide-react';
import { fotoNegocio } from '@/lib/fotos';
import { formatCOP } from '@/lib/format';
import type { OffersResponse } from '@/lib/types';
import { Foto } from '../ui/Foto';
import { DemoBadge } from '../ui/DemoBadge';
import { SelloVerificado } from '../confianza/SelloVerificado';
import { hastaTexto, InsigniaOferta, PrecioAntes } from './Oferta';

/** Tarjeta de oferta de hospedaje: hotel, habitación en oferta y precio por noche antes y después. */
export async function TarjetaOfertaHospedaje({ oferta: o }: { oferta: OffersResponse['lodging'][number] }) {
  const tr = await getTr();
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5 transition duration-500 ease-[var(--ease-viaje)] hover:-translate-y-1.5 hover:shadow-suave hover:ring-naranja-500" data-testid="oferta-hospedaje">
      <div className="relative aspect-[16/10] overflow-hidden bg-naranja-50">
        <Foto foto={o.cover ? undefined : fotoNegocio(o.business.category.slug)} src={o.cover?.url} alt={o.cover?.alt} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-selva-950/55 to-transparent" aria-hidden />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <InsigniaOferta percent={o.promo.percent} className="text-xs" />
          {o.business.isDemo && <DemoBadge />}
        </div>
        <p className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white drop-shadow">
          <MapPin className="h-3.5 w-3.5" aria-hidden />{o.business.neighborhood ? `${o.business.neighborhood}, ` : ''}{o.business.destination.name}
        </p>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-semibold text-selva-900 group-hover:text-naranja-700">
          <Link href={`/negocios/${o.business.slug}#hospedaje`} className="after:absolute after:inset-0 focus:outline-none">{o.business.name}</Link>
        </h3>
        {o.business.verified && <div className="mt-1"><SelloVerificado /></div>}
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pizarra">
          <span className="inline-flex items-center gap-1"><BedDouble className="h-4 w-4 text-naranja-600" aria-hidden />{o.room.name}</span>
          <span className="inline-flex items-center gap-1"><Users className="h-4 w-4 text-naranja-600" aria-hidden />Hasta {o.room.maxGuests}</span>
        </p>
        <div className="mt-auto flex items-end justify-between border-t border-selva-900/5 pt-4">
          <p>
            <span className="text-xs text-pizarra">{tr("Desde", "From")}</span> <PrecioAntes cop={o.promo.listPriceCop} className="text-xs" />
            <span className="block text-xl font-bold text-coral-600">{formatCOP(o.promo.priceFromCop)}</span>
            <span className="text-xs text-pizarra">{tr("la noche", "per night")}</span>
          </p>
          <p className="rounded-full bg-coral-100 px-2.5 py-1 text-xs font-semibold text-coral-600">{hastaTexto(o.promo.endsAt, await getIdioma())}</p>
        </div>
      </div>
    </article>
  );
}
