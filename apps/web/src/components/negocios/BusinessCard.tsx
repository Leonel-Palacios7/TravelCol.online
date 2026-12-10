'use client';

import Link from 'next/link';
import { useT } from '@/components/preferencias/Preferencias';
import { Globe, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { SelloVerificado } from '../confianza/SelloVerificado';
import type { BusinessPublic } from '@/lib/types';
import { fotoNegocio } from '@/lib/fotos';
import { formatCOP } from '@/lib/format';
import { dominio } from '@/lib/dominio';
import { DemoBadge } from '../ui/DemoBadge';
import { Foto } from '../ui/Foto';
import { BusinessIcon } from './BusinessIcon';
import { OpenNowBadge } from './Horario';
import { FavoritoNegocio } from './FavoritoNegocio';
import { ResumenCalificacion } from './Estrellas';

/** Tarjeta de un comercio del directorio: foto de su categoría, barrio y municipio. */
export function BusinessCard({
  business: b,
  prioridad = false,
}: {
  business: BusinessPublic;
  prioridad?: boolean;
}) {
  const foto = fotoNegocio(b.category.slug, b.slug);
  const web = b.isOnline ? dominio(b.website) : null;
  const t = useT();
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
        <div className="absolute top-3 left-3 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-selva-900 shadow-sm">
            <BusinessIcon icon={b.category.icon} className="h-3.5 w-3.5 text-naranja-600" />
            {t(b.category.name)}
          </span>
          {b.plan.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-naranja-500 px-2.5 py-0.5 text-[11px] font-semibold text-tinta shadow-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              {t('Destacado')}
            </span>
          )}
          {b.isOnline && (
            <span className="inline-flex items-center gap-1 rounded-full bg-anil-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <Globe className="h-3.5 w-3.5" aria-hidden />
              {t('En línea')}
            </span>
          )}
          {b.isDemo && <DemoBadge />}
        </div>
        <p className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-selva-900 shadow-sm">
          <MapPin className="h-3.5 w-3.5 text-naranja-600" aria-hidden />
          {b.destination.name}
          <span className="sr-only">, {b.destination.department}</span>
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
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {b.verified && <SelloVerificado />}
          <ResumenCalificacion rating={b.rating} />
          {b.whatsapp && (
            <span className="inline-flex items-center gap-1 text-xs text-selva-700">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden />WhatsApp
            </span>
          )}
        </div>
        {web && (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-anil-700">
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{web}</span>
          </p>
        )}
        <p className="mt-1.5 flex items-center gap-1 text-xs text-pizarra">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-naranja-600" aria-hidden />
          <span>
            <span className="font-semibold text-selva-900">{b.destination.name}</span>, {b.destination.department}
            {b.neighborhood ? ` · ${t(b.neighborhood)}` : ''}
          </span>
        </p>
        <p className="mt-1.5 line-clamp-2 text-sm text-pizarra">{t(b.description)}</p>
        {b.lodgingFromCop && (
          <p className="mt-2 text-sm text-pizarra">
            {t('Desde')} <span className="text-base font-bold text-selva-900">{formatCOP(b.lodgingFromCop)}</span> {t('la noche')}
          </p>
        )}
        <div className="mt-auto pt-4">
          <OpenNowBadge hours={b.weeklyHours} fallback={b.openingHours} />
        </div>
      </div>
      {/* Encima del enlace que cubre la tarjeta. */}
      <FavoritoNegocio businessId={b.id} nombre={b.name} municipio={b.destination} className="absolute top-3 right-3 z-10" />
    </article>
  );
}
