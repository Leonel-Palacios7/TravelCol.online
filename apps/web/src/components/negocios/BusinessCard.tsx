import Link from 'next/link';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { Crown, Globe, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { ChipEnLinea, Cobertura, SelloDominio } from './EnLinea';
import { SelloVerificado } from '../confianza/SelloVerificado';
import type { BusinessPublic } from '@/lib/types';
import { fotoNegocio } from '@/lib/fotos';
import { formatCOP } from '@/lib/format';
import { DemoBadge } from '../ui/DemoBadge';
import { Foto } from '../ui/Foto';
import { BusinessIcon } from './BusinessIcon';
import { OpenNowBadge } from './Horario';
import { FavoritoNegocio } from './FavoritoNegocio';
import { ResumenCalificacion } from './Estrellas';
import { LogoNegocio } from './LogoNegocio';

/** Tarjeta de un comercio del directorio: foto de su categoría, barrio y municipio. */
export async function BusinessCard({
  business: b,
  prioridad = false,
}: {
  business: BusinessPublic;
  prioridad?: boolean;
}) {
  const tr = await getTr();
  const idioma = await getIdioma();
  const foto = fotoNegocio(b.category.slug);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5 transition duration-500 ease-[var(--ease-viaje)] hover:-translate-y-1.5 hover:shadow-suave">
      <div className="relative aspect-[16/10] overflow-hidden bg-naranja-50">
        <Foto
          foto={b.cover ? undefined : foto}
          src={b.cover?.url}
          alt={b.cover?.alt ?? tr(foto.alt, foto.altEn ?? foto.alt)}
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
            {nombreCategoria(b.category, idioma)}
          </span>
          {b.plan.slug === 'premium' ? (
            <span className="insignia-premium inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <Crown className="h-3.5 w-3.5 text-miel-300" aria-hidden />
              Premium
            </span>
          ) : b.plan.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-naranja-500 px-2.5 py-0.5 text-[11px] font-semibold text-tinta shadow-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Destacado
            </span>
          )}
          {b.sponsored && (
            <span className="inline-flex items-center rounded-full bg-selva-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm" data-testid="chip-patrocinado">
              {tr('Patrocinado', 'Sponsored')}
            </span>
          )}
          {b.isOnline && <ChipEnLinea />}
          {b.isDemo && <DemoBadge />}
        </div>
        {b.isOnline && b.domain ? (
          <p className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white drop-shadow">
            <Globe className="h-3.5 w-3.5" aria-hidden />{b.domain}
          </p>
        ) : (
          <p className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white drop-shadow">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {b.neighborhood ? `${b.neighborhood}, ` : ''}
            {b.destination.name}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          {b.logoUrl && <LogoNegocio url={b.logoUrl} nombre={b.name} size={44} />}
          <h3 className="text-lg leading-snug font-semibold text-selva-900 transition-colors group-hover:text-naranja-700">
            <Link
              href={`/negocios/${b.slug}`}
              className="after:absolute after:inset-0 focus:outline-none"
            >
              {b.name}
            </Link>
          </h3>
        </div>
        <p className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-full bg-naranja-50 px-2.5 py-0.5 text-xs font-semibold text-naranja-800 ring-1 ring-naranja-200" data-testid="municipio-negocio">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {b.isOnline && !b.isHybrid ? tr("Desde ", "From ") : ''}{b.destination.name}{b.destination.department ? `, ${b.destination.department}` : ''}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {b.verified && <SelloVerificado />}
          {b.isOnline && b.domainVerified && <SelloDominio />}
          <ResumenCalificacion rating={b.rating} />
          {b.whatsapp && (
            <span className="inline-flex items-center gap-1 text-xs text-selva-700">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden />WhatsApp
            </span>
          )}
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm text-pizarra">{b.description}</p>
        {b.lodgingFromCop && (
          <p className="mt-2 text-sm text-pizarra">
            {tr("Desde ", "From ")}<span className="text-base font-bold text-selva-900">{formatCOP(b.lodgingFromCop)}</span> {tr('la noche', 'per night')}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4">
          {b.isOnline && !b.isHybrid ? <Cobertura value={b.onlineCoverage} /> : <OpenNowBadge hours={b.weeklyHours} fallback={b.openingHours} />}
        </div>
      </div>
      {/* Encima del enlace que cubre la tarjeta. */}
      <FavoritoNegocio businessId={b.id} nombre={b.name} className="absolute top-3 right-3 z-10" municipio={{ slug: b.destination.slug, name: b.destination.name }} slug={b.slug} />
    </article>
  );
}
