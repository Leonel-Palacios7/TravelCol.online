'use client';

import Link from 'next/link';
import { useT } from '@/components/preferencias/Preferencias';
import { useIdioma } from '@/components/preferencias/Preferencias';
import { LOCALE, type Idioma } from '@/lib/i18n/core';
import { Clock, MapPin, ShieldCheck, Star, Tag } from 'lucide-react';
import { LABELS, type ServiceCardDto } from '@travelcol/contracts';
import { formatCOP, formatDuration } from '@/lib/format';

/** Último día del descuento (el fin guardado es exclusivo: medianoche del día siguiente). */
const formatShortDate = (iso: string, idioma: Idioma) =>
  new Intl.DateTimeFormat(LOCALE[idioma], { day: 'numeric', month: 'short', timeZone: 'America/Bogota' }).format(new Date(new Date(iso).getTime() - 1));
import { FOTO_CATEGORIA } from '@/lib/fotos';
import { DemoBadge } from '../ui/DemoBadge';
import { Foto } from '../ui/Foto';

/**
 * Tarjeta de experiencia al estilo de los grandes portales de viaje: foto protagonista,
 * calificación visible, ubicación, duración y precio "desde" por persona.
 */
export function ServiceCard({ service, prioridad = false }: { service: ServiceCardDto; prioridad?: boolean }) {
  const respaldo = FOTO_CATEGORIA[service.category.slug];
  const t = useT();
  const idioma = useIdioma();
  // Las ilustraciones SVG de la semilla antigua se cambian por la foto de su categoría.
  const usarRespaldo = !service.cover || (service.cover.url.endsWith('.svg') && !!respaldo);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5 transition duration-500 ease-[var(--ease-viaje)] hover:-translate-y-1.5 hover:shadow-suave hover:ring-naranja-500 focus-within:ring-naranja-500">
      <div className="relative aspect-[4/3] overflow-hidden bg-selva-50">
        <Foto
          foto={usarRespaldo ? respaldo : undefined}
          src={usarRespaldo ? undefined : service.cover?.url}
          alt={usarRespaldo ? (respaldo?.alt ?? '') : service.cover?.alt}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          prioridad={prioridad}
          className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-selva-950/55 to-transparent" aria-hidden />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap gap-1.5">
            <span className="truncate rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-selva-900 shadow-sm backdrop-blur">{t(service.category.name)}</span>
            {service.isDemo && <DemoBadge />}
          </div>
          {service.discountPercent != null && (
            <p className="inline-flex shrink-0 items-center gap-1 rounded-full bg-naranja-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
              <Tag className="h-3.5 w-3.5" aria-hidden />−{service.discountPercent} %
            </p>
          )}
        </div>
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-white drop-shadow">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{service.destination.name}<span className="hidden sm:inline">, {service.destination.department}</span></span>
          </p>
          {service.reviewCount > 0 && service.ratingAverage !== null && (
            <p className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-selva-900 shadow-sm">
              <Star className="h-3.5 w-3.5 fill-miel-500 text-miel-500" aria-hidden />
              {service.ratingAverage.toFixed(1)}
              <span className="font-normal text-pizarra">({service.reviewCount})</span>
              <span className="sr-only">{t(service.reviewCount === 1 ? t('reseña') : t('reseñas'))}</span>
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-semibold text-selva-900 transition-colors group-hover:text-selva-700">
          <Link href={`/experiencias/${service.slug}`} className="after:absolute after:inset-0 focus:outline-none">
            {t(service.title)}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-pizarra">{t(service.summary)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-pizarra">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{formatDuration(service.durationMinutes, idioma)}</span>
          <span>{t('Cancelación {p}', { p: t(LABELS.cancellationPolicy[service.cancellationPolicy]).toLowerCase() })}</span>
          {service.provider.rntVerified && (
            <span className="inline-flex items-center gap-1 text-selva-700"><ShieldCheck className="h-3.5 w-3.5" aria-hidden />{t('RNT verificado')}</span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between border-t border-selva-900/5 pt-4">
          <p>
            <span className="text-xs text-pizarra">{t('Desde')}</span>
            {service.discountPercent != null && service.listPriceCop > service.priceCop && (
              <span className="ml-1.5 text-xs text-pizarra line-through">
                <span className="sr-only">{t('Antes')} </span>{formatCOP(service.listPriceCop)}
              </span>
            )}
            <span className={`block text-xl font-bold ${service.discountPercent != null ? 'text-naranja-700' : 'text-selva-900'}`}>
              {service.discountPercent != null && <span className="sr-only">{t('Ahora')} </span>}
              {formatCOP(service.priceCop)}
            </span>
            <span className="text-xs text-pizarra">{t('por persona')}</span>
          </p>
          {service.discountPercent != null && service.discountEndsAt ? (
            <p className="text-right text-xs font-semibold text-naranja-800">{t('Hasta el {fecha}', { fecha: formatShortDate(service.discountEndsAt, idioma) })}</p>
          ) : (
            service.reviewCount === 0 && <p className="rounded-full bg-anil-100 px-2.5 py-1 text-xs font-semibold text-anil-700">{t('Nuevo')}</p>
          )}
        </div>
      </div>
    </article>
  );
}
