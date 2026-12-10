import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Globe, ShieldCheck, Store, Truck } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { cn } from '@/lib/cn';
import type { BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { getT } from '@/lib/i18n/server';

export const metadata: Metadata = {
  title: 'Negocios en línea de Villeta, Sasaima y La Vega',
  description:
    'Tiendas virtuales y servicios en línea de la región, cada uno con su propio dominio: compra a productores y comercios locales desde cualquier lugar.',
  alternates: { canonical: '/negocios/en-linea' },
};

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

const PASOS = [
  { Icon: Store, titulo: 'Registra tu negocio', texto: 'Elige «En línea» y escribe el dominio de tu tienda (https://…).' },
  { Icon: ShieldCheck, titulo: 'Lo revisamos', texto: 'Comprobamos que el sitio exista y corresponda a tu negocio antes de publicarlo.' },
  { Icon: Globe, titulo: 'Recibe visitas', texto: 'Los viajeros llegan a tu sitio desde el directorio, con tu dominio a la vista.' },
];

/** Directorio de negocios virtuales: venden o atienden en línea desde su propio dominio. */
export default async function NegociosEnLineaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const t = await getT();
  const destination = str(sp.destination);
  const page = Math.max(1, Number(str(sp.page)) || 1);
  const params = new URLSearchParams({ enLinea: '1', page: String(page), pageSize: '24', orden: 'destacados' });
  if (destination) params.set('destination', destination);
  const [destinations, result] = await Promise.all([
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => [] as DestinationRow[]),
    apiGet<Paged<BusinessPublic>>(`/businesses?${params}`, { auth: false, revalidate: 30 }).catch(() => null),
  ]);
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const link = (o: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ destination, ...o })) if (v) p.set(k, v);
    return `/negocios/en-linea${p.size ? `?${p}` : ''}`;
  };

  return (
    <>
      <PageHeader eyebrow={t('Compra local desde donde estés')} title={t('Negocios en línea')}>
        {t('Tiendas virtuales y servicios digitales de Villeta, Sasaima y La Vega, cada uno con su propio dominio. Productos de la región que llegan hasta tu casa.')}
      </PageHeader>

      <section className="container-tc py-10">
        <nav aria-label={t('Municipios')} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={link({ destination: null, page: null })} className={cn('chip', !destination && 'chip-activo')}>
            <Globe className="h-4 w-4" aria-hidden />{t('Todos')}
          </Link>
          {destinations.map((d) => (
            <Link key={d.slug} href={link({ destination: d.slug, page: null })} className={cn('chip', destination === d.slug && 'chip-activo')} aria-current={destination === d.slug ? 'page' : undefined}>
              {d.name}
            </Link>
          ))}
        </nav>

        {!result ? (
          <p className="mt-8 rounded-2xl bg-white p-6 text-pizarra ring-1 ring-selva-900/5">{t('No pudimos cargar el directorio. Intenta de nuevo en un momento.')}</p>
        ) : result.items.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white p-8 text-center ring-1 ring-selva-900/5">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-anil-100 text-anil-700"><Globe className="h-7 w-7" aria-hidden /></span>
            <h2 className="mt-4 text-xl font-semibold text-selva-900">{t('Aún no hay negocios en línea {donde}', { donde: t(destination ? 'en este municipio' : 'publicados') })}</h2>
            <p className="mx-auto mt-2 max-w-md text-pizarra">{t('¿Tienes una tienda virtual en la región? Sé de los primeros en aparecer aquí.')}</p>
            <Link href="/cuenta/negocios/nuevo?virtual=1" className="btn-primary mt-5">{t('Registrar mi negocio en línea')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
        ) : (
          <>
            <p className="mt-6 text-sm text-pizarra">{t(result.total === 1 ? '{n} negocio en línea' : '{n} negocios en línea', { n: result.total })}</p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((b, i) => <BusinessCard key={b.id} business={b} prioridad={i < 3} />)}
            </div>
            {pages > 1 && (
              <nav aria-label={t('Paginación')} className="mt-8 flex items-center justify-center gap-2">
                {page > 1 && <Link href={link({ page: String(page - 1) })} className="btn-ghost">{t('Anterior')}</Link>}
                <span className="text-sm text-pizarra">{t('Página {page} de {pages}', { page, pages })}</span>
                {page < pages && <Link href={link({ page: String(page + 1) })} className="btn-ghost">{t('Siguiente')}</Link>}
              </nav>
            )}
          </>
        )}

        <p className="mt-8 flex items-start gap-2 rounded-2xl bg-anil-100/60 p-4 text-sm text-selva-900">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-anil-700" aria-hidden />
          {t('Las compras se hacen en el sitio de cada negocio. Antes de pagar, revisa sus condiciones de envío, cambios y garantía (Ley 1480 de 2011).')}
        </p>
      </section>

      <section className="container-tc pb-16">
        <div className="overflow-hidden rounded-3xl bg-selva-900 p-8 text-white sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <div>
              <p className="script text-3xl text-naranja-300">{t('¿Vendes en línea?')}</p>
              <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{t('Suma tu tienda virtual al directorio de la región')}</h2>
              <p className="mt-3 text-white/75">{t('Con tu propio dominio, sello de verificación y los mismos planes del directorio.')}</p>
              <Link href="/cuenta/negocios/nuevo?virtual=1" className="btn-miel mt-6">{t('Registrar mi negocio en línea')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <ol className="grid gap-4 sm:grid-cols-3">
              {PASOS.map(({ Icon, titulo, texto }, i) => (
                <li key={titulo} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/10">
                  <span className="flex items-center gap-2 text-sm font-semibold text-naranja-200">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-naranja-500 text-tinta">{i + 1}</span>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="mt-3 font-semibold">{t(titulo)}</p>
                  <p className="mt-1 text-sm text-white/70">{t(texto)}</p>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-white/60"><BadgeCheck className="h-4 w-4" aria-hidden />{t('Revisamos cada dominio antes de publicarlo.')}</p>
        </div>
      </section>
    </>
  );
}
