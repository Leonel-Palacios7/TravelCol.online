import Link from 'next/link';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { Clock, MapPin, ShieldCheck, Star } from 'lucide-react';
import { labelsFor, type ServiceCardDto } from '@travelcol/contracts';
import { formatCOP, formatDuration } from '@/lib/format';
import { FOTO_CATEGORIA } from '@/lib/fotos';
import { DemoBadge } from '../ui/DemoBadge';
import { hastaTexto, InsigniaOferta, PrecioAntes } from '../ofertas/Oferta';
import { Foto } from '../ui/Foto';

/**
 * Tarjeta de experiencia al estilo de los grandes portales de viaje: foto protagonista,
 * calificación visible, ubicación, duración y precio "desde" por persona.
 */
export async function ServiceCard({ service, prioridad = false }: { service: ServiceCardDto; prioridad?: boolean }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const idioma = await getIdioma();
  const respaldo = FOTO_CATEGORIA[service.category.slug];
  // Las ilustraciones SVG de la semilla antigua se cambian por la foto de su categoría.
  const usarRespaldo = !service.cover || (service.cover.url.endsWith('.svg') && !!respaldo);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5 transition duration-500 ease-[var(--ease-viaje)] hover:-translate-y-1.5 hover:shadow-suave hover:ring-naranja-500 focus-within:ring-naranja-500" data-testid="tarjeta-experiencia">
      <div className="relative aspect-[4/3] overflow-hidden bg-selva-50">
        <Foto
          foto={usarRespaldo ? respaldo : undefined}
          src={usarRespaldo ? undefined : service.cover?.url}
          alt={usarRespaldo ? (respaldo ? tr(respaldo.alt, respaldo.altEn ?? respaldo.alt) : '') : service.cover?.alt}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          prioridad={prioridad}
          className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-selva-950/55 to-transparent" aria-hidden />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-selva-900 shadow-sm backdrop-blur">{nombreCategoria(service.category, idioma)}</span>
          {service.isDemo && <DemoBadge />}
          {service.promo && <InsigniaOferta percent={service.promo.percent} />}
        </div>
        {/* Ubicación y calificación comparten una fila: nunca se montan una sobre otra. */}
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-white drop-shadow" data-testid="ubicacion-experiencia">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{service.destination.name}, {service.destination.department}</span>
          </p>
          {service.reviewCount > 0 && service.ratingAverage !== null && (
            <p className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-selva-900 shadow-sm" data-testid="calificacion-experiencia">
              <Star className="h-3.5 w-3.5 fill-miel-500 text-miel-500" aria-hidden />
              {service.ratingAverage.toFixed(1)}
              <span className="font-normal text-pizarra">({service.reviewCount})</span>
              <span className="sr-only">{service.reviewCount === 1 ? tr("reseña", "review") : tr("reseñas", "reviews")}</span>
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-semibold text-selva-900 transition-colors group-hover:text-selva-700">
          <Link href={`/experiencias/${service.slug}`} className="after:absolute after:inset-0 focus:outline-none">
            {service.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-pizarra">{service.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-pizarra">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{formatDuration(service.durationMinutes)}</span>
          <span>{tr(`Cancelación ${LBL.cancellationPolicy[service.cancellationPolicy].toLowerCase()}`, `${LBL.cancellationPolicy[service.cancellationPolicy]} cancellation`)}</span>
          {service.provider.rntVerified && (
            <span className="inline-flex items-center gap-1 text-selva-700"><ShieldCheck className="h-3.5 w-3.5" aria-hidden />{tr('RNT verificado', 'Verified RNT')}</span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between border-t border-selva-900/5 pt-4">
          <p>
            <span className="text-xs text-pizarra">{tr("Desde", "From")}</span>
            {service.promo && <PrecioAntes cop={service.promo.listPriceCop} className="ml-1.5 text-xs" />}
            <span className={service.promo ? 'block text-xl font-bold text-coral-600' : 'block text-xl font-bold text-selva-900'}>{formatCOP(service.priceCop)}</span>
            <span className="text-xs text-pizarra">{tr("por persona", "per person")}</span>
          </p>
          {service.promo ? (
            <p className="rounded-full bg-coral-100 px-2.5 py-1 text-xs font-semibold text-coral-600">{hastaTexto(service.promo.endsAt, idioma)}</p>
          ) : service.reviewCount === 0 && <p className="rounded-full bg-anil-100 px-2.5 py-1 text-xs font-semibold text-anil-700">{tr("Nuevo", "New")}</p>}
        </div>
      </div>
    </article>
  );
}
