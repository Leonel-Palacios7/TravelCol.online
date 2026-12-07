import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Store } from 'lucide-react';
import { ListaNegocios } from '@/components/negocios/ShareSave';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { JsonLd } from '@/components/seo/JsonLd';
import { abs, migasJsonLd } from '@/lib/seo';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: 'Comercio local: tiendas, droguerías, hoteles y más',
  description:
    'Directorio de comercios en Villeta, Sasaima y La Vega: tiendas de barrio, droguerías, panaderías, hoteles, supermercados, restaurantes y más. Encuentra lo que necesitas durante tu viaje.',
  alternates: { canonical: '/negocios' },
};

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

export default async function NegociosPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = str(sp.q).slice(0, 80);
  const category = str(sp.category);
  const destination = str(sp.destination);
  const open = str(sp.open) === '1' ? '1' : '';
  const sort = ['nombre', 'recientes'].includes(str(sp.sort)) ? str(sp.sort) : '';
  const page = Math.max(1, Number(str(sp.page)) || 1);

  const params = new URLSearchParams({ page: String(page), pageSize: '12' });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (destination) params.set('destination', destination);
  if (open) params.set('open', open);
  if (sort) params.set('sort', sort);

  const [categories, destinations, result] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<Paged<BusinessPublic>>(`/businesses?${params}`, { auth: false, revalidate: 30 }).catch(() => null),
  ]);
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const link = (o: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const base: Record<string, string> = { q, category, destination, open, sort };
    for (const [k, v] of Object.entries({ ...base, ...o })) if (v) p.set(k, v);
    return `/negocios${p.size ? `?${p}` : ''}`;
  };

  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Comercio local', ruta: '/negocios' }]),
          ...(result?.items.length
            ? [{
                '@context': 'https://schema.org',
                '@type': 'ItemList',
                itemListElement: result.items.map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/negocios/${b.slug}`), name: b.name })),
              }]
            : []),
        ]}
      />
      <PageHeader eyebrow="Comercio local" title="Todo lo que necesitas, cerca de tu viaje">
        Tiendas de barrio, droguerías, panaderías, hospedajes y supermercados de Villeta, Sasaima y La Vega. Negocios reales de la región, con su horario y teléfono a la mano.
      </PageHeader>

      <div className="container-tc relative z-10 -mt-6">
        <form action="/negocios" className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end" role="search">
          {category && <input type="hidden" name="category" value={category} />}
          {open && <input type="hidden" name="open" value={open} />}
          <div className="flex-1">
            <label htmlFor="q" className="label">¿Qué buscas?</label>
            <input id="q" name="q" defaultValue={q} placeholder="Pan, droguería, hotel con piscina…" className="input" maxLength={80} />
          </div>
          <div className="sm:w-56">
            <label htmlFor="destination" className="label">Municipio</label>
            <select id="destination" name="destination" defaultValue={destination} className="input">
              <option value="">Todos</option>
              {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </select>
          </div>
          <div className="sm:w-48">
            <label htmlFor="sort" className="label">Ordenar por</label>
            <select id="sort" name="sort" defaultValue={sort} className="input">
              <option value="">Recomendados</option>
              <option value="nombre">Nombre (A–Z)</option>
              <option value="recientes">Más nuevos</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>
      </div>

      <section className="container-tc py-10">
        <nav aria-label="Categorías de comercio" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={link({ open: open ? null : '1', page: null })} className={cn('chip', open && 'chip-activo')} aria-current={open ? 'true' : undefined}>
            <Clock className="h-4 w-4" aria-hidden />Abierto ahora
          </Link>
          <span className="mx-1 hidden w-px self-stretch bg-selva-900/10 sm:block" aria-hidden />
          <Link href={link({ category: null, page: null })} className={cn('chip', !category && 'chip-activo')}>
            <Store className="h-4 w-4" aria-hidden />Todos
          </Link>
          {categories.map((c) => (
            <Link key={c.slug} href={link({ category: c.slug, page: null })} className={cn('chip', category === c.slug && 'chip-activo')} aria-current={category === c.slug ? 'page' : undefined}>
              <BusinessIcon icon={c.icon} className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">{c._count.businesses}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          {!result ? (
            <EmptyState title="No pudimos cargar el directorio">Revisa tu conexión o inténtalo de nuevo en unos minutos.</EmptyState>
          ) : result.items.length ? (
            <>
              <p className="mb-4 text-sm text-pizarra" aria-live="polite">
                {result.total} {result.total === 1 ? 'comercio encontrado' : 'comercios encontrados'}
              </p>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((b, i) => (
                  <div key={b.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 80}ms` } as React.CSSProperties}>
                    <BusinessCard business={b} prioridad={i < 3} />
                  </div>
                ))}
              </div>
              {pages > 1 && (
                <nav aria-label="Paginación" className="mt-8 flex items-center justify-center gap-2">
                  {page > 1 && <Link className="btn-ghost" href={link({ page: String(page - 1) })}>Anterior</Link>}
                  <span className="text-sm text-pizarra">Página {page} de {pages}</span>
                  {page < pages && <Link className="btn-ghost" href={link({ page: String(page + 1) })}>Siguiente</Link>}
                </nav>
              )}
            </>
          ) : (
            <EmptyState title="Aún no hay comercios con esos filtros" action={<Link href="/negocios" className="btn-primary">Ver todos</Link>}>
              Prueba otra categoría u otro municipio.
            </EmptyState>
          )}
        </div>

        <ListaNegocios tipo="guardados" titulo="Tus guardados" />
        <ListaNegocios tipo="vistos" titulo="Vistos recientemente" />

        <aside className="reveal mt-14 flex flex-col items-start gap-4 rounded-xl2 bg-gradient-to-br from-anil-100 via-naranja-50 to-miel-100 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="script text-2xl text-naranja-700">¿Tienes un negocio?</p>
            <h2 className="text-2xl font-bold text-selva-900">Que los viajeros te encuentren</h2>
            <p className="mt-1 max-w-xl text-pizarra">Publica tu tienda, droguería, panadería u hospedaje con una mensualidad fija. Sin comisiones por venta.</p>
          </div>
          <Link href="/para-negocios" className="btn-primary shrink-0">Ver planes</Link>
        </aside>
      </section>
    </>
  );
}
