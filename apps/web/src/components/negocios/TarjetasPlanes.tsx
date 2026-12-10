import Link from 'next/link';
import { Check, Crown, Minus, Sparkles } from 'lucide-react';
import { PLAN_BENEFICIOS, type PlanOferta } from '@travelcol/contracts';
import { getIdioma, getTr } from '@/lib/i18n/server';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PlanRow } from '@/lib/types';

const ES_OFERTA = (s: string): s is PlanOferta => s === 'gratis' || s === 'destacado' || s === 'premium';

/**
 * Tres tarjetas: Gratis, Destacado (recomendado) y Premium. Cada una lista todos los beneficios con
 * ✓ o — para comparar de un vistazo, con los colores de TravelCol.
 */
export async function TarjetasPlanes({ plans }: { plans: PlanRow[] }) {
  const tr = await getTr();
  const en = (await getIdioma()) === 'en';
  const oferta = plans.filter((p) => ES_OFERTA(p.slug));
  return (
    <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
      {oferta.map((p, i) => {
        const slug = p.slug as PlanOferta;
        const premium = slug === 'premium';
        const recomendado = slug === 'destacado';
        const gratis = p.priceCop === 0;
        const nombre = en ? (p.nameEn ?? p.name) : p.name;
        return (
          <article
            key={p.id}
            data-testid={`plan-${p.slug}`}
            className={cn(
              'reveal relative flex flex-col rounded-xl2 p-7 transition duration-500 hover:-translate-y-1',
              premium
                ? 'plan-premium text-white shadow-suave'
                : cn('bg-white shadow-tarjeta ring-1 ring-selva-900/5 hover:shadow-suave', recomendado && 'ring-2 ring-naranja-500 lg:-my-3 lg:py-10'),
            )}
            style={{ '--reveal-delay': `${i * 100}ms` } as React.CSSProperties}
          >
            {recomendado && (
              <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-naranja-500 px-3 py-0.5 text-xs font-semibold text-tinta">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> {tr('Recomendado', 'Recommended')}
              </span>
            )}
            {premium && (
              <span className="absolute -top-3.5 left-7 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-miel-300 to-naranja-400 px-3 py-1 text-xs font-bold text-tinta shadow">
                <Crown className="h-3.5 w-3.5" aria-hidden /> {tr('Todo incluido', 'All included')}
              </span>
            )}
            <h3 className={cn('flex items-center gap-2 text-xl font-bold', premium ? 'text-white' : 'text-selva-900')}>
              {premium && <Crown className="h-5 w-5 text-miel-300" aria-hidden />}
              {nombre}
            </h3>
            <p className={cn('mt-1 min-h-10 text-sm', premium ? 'text-white/75' : 'text-pizarra')}>{en ? (p.descriptionEn ?? p.description) : p.description}</p>
            <p className="mt-5">
              <span className={cn('text-4xl font-bold tracking-tight', premium ? 'text-white' : 'text-selva-900')}>{gratis ? tr('Gratis', 'Free') : formatCOP(p.priceCop)}</span>
              <span className={cn('ml-1 text-sm', premium ? 'text-white/70' : 'text-pizarra')}>{gratis ? tr('para siempre', 'forever') : tr('/ mes', '/ month')}</span>
            </p>
            <ul className="mt-6 space-y-2.5 text-sm">
              {PLAN_BENEFICIOS.map((b) => {
                const v = b[slug];
                const tiene = v !== false;
                return (
                  <li key={b.es} className={cn('flex gap-2', !tiene && (premium ? 'text-white/40' : 'text-pizarra/60'))}>
                    {tiene
                      ? <Check className={cn('mt-0.5 h-4 w-4 shrink-0', premium ? 'text-miel-300' : 'text-selva-600')} aria-hidden />
                      : <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
                    <span>
                      <span className="sr-only">{tiene ? tr('Incluye: ', 'Includes: ') : tr('No incluye: ', 'Not included: ')}</span>
                      {en ? b.en : b.es}
                      {Array.isArray(v) && <strong className={cn('ml-1', premium ? 'text-white' : 'text-selva-900')}>· {en ? v[1] : v[0]}</strong>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-auto pt-7">
              <Link
                href={`/cuenta/negocios/nuevo?plan=${p.slug}`}
                className={cn('w-full', premium ? 'btn bg-gradient-to-r from-miel-300 to-naranja-400 text-tinta shadow-lg hover:brightness-105' : recomendado ? 'btn-primary' : 'btn-ghost')}
              >
                {gratis ? tr('Publicar gratis', 'List for free') : tr(`Elegir ${nombre}`, `Choose ${nombre}`)}
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
