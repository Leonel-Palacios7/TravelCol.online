import Link from 'next/link';
import { BadgeCheck, Clock, MapPin } from 'lucide-react';
import type { BusinessPublic } from '@/lib/types';
import { fotoNegocio } from '@/lib/fotos';
import { DemoBadge } from '../ui/DemoBadge';
import { Foto } from '../ui/Foto';
import { BusinessIcon } from './BusinessIcon';

/** Tarjeta de un comercio del directorio: foto de su categoría, barrio y municipio. */
export function BusinessCard({
  business: b,
  prioridad = false,
}: {
  business: BusinessPublic;
  prioridad?: boolean;
}) {
  const foto = fotoNegocio(b.category.slug);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5 transition duration-500 ease-[var(--ease-viaje)] hover:-translate-y-1.5 hover:shadow-suave">
      <div className="relative aspect-[16/10] overflow-hidden bg-naranja-50">
        <Foto
          foto={foto}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          prioridad={prioridad}
          className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-selva-950/55 to-transparent"
          aria-hidden
        />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-selva-900 shadow-sm">
            <BusinessIcon icon={b.category.icon} className="h-3.5 w-3.5 text-naranja-600" />
            {b.category.name}
          </span>
          {b.isDemo && <DemoBadge />}
        </div>
        {b.plan.isFeatured && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-naranja-500 px-2.5 py-0.5 text-[11px] font-semibold text-tinta shadow-sm">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
            Destacado
          </span>
        )}
        <p className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white drop-shadow">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {b.neighborhood ? `${b.neighborhood}, ` : ''}
          {b.destination.name}
        </p>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-semibold text-selva-900 transition-colors group-hover:text-naranja-700">
          <Link
            href={`/negocios/${b.slug}`}
            className="after:absolute after:inset-0 focus:outline-none"
          >
            {b.name}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-pizarra">{b.description}</p>
        <div className="mt-auto pt-4">
          <p
            className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs ${b.openingHours ? 'bg-selva-50 text-selva-900' : 'bg-arena text-pizarra'}`}
          >
            <Clock className="mt-px h-3.5 w-3.5 shrink-0 text-selva-600" aria-hidden />
            <span>
              <span className="font-semibold">Horario: </span>
              {b.openingHours ?? 'Consúltalo con el negocio'}
            </span>
          </p>
        </div>
      </div>
    </article>
  );
}
