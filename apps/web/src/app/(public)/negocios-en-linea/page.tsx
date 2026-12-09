import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Globe, ShieldCheck, Truck } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { JsonLd } from '@/components/seo/JsonLd';
import { abs, migasJsonLd } from '@/lib/seo';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: 'Negocios en línea de Villeta, Sasaima y La Vega',
  description:
    'Tiendas virtuales y servicios en línea de la región con su propio dominio: café, artesanías, productos del campo y más, con envíos a toda Colombia. Dominios verificados por TravelCol.',
  alternates: { canonical: '/negocios-en-linea' },
};

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

const PASOS = [
  { icon: Globe, titulo: 'Tienen su propio dominio', texto: 'Cada negocio vende desde su sitio (https://sunegocio.com), no desde una red social prestada.' },
  { icon: BadgeCheck, titulo: 'Dominio verificado', texto: 'El sello indica que el negocio publicó un registro en el DNS de su dominio: demostró que el sitio es suyo.' },
  { icon: ShieldCheck, titulo: 'Revisados por TravelCol', texto: 'Aprobamos cada ficha antes de publicarla y puedes reportar un negocio si algo no cuadra.' },
];

export default async function NegociosEnLineaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = str(sp.q).slice(0, 80);
  const category = str(sp.category);
  const destination = str(sp.destination);
  const dominio = str(sp.dominio) === '1' ? '1' : '';
  const page = Math.max(1, Number(str(sp.page)) || 1);

  const params = new URLSearchParams({ enLinea: '1', page: String(page), pageSize: '12' });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (destination) params.set('destination', destination);
  if (dominio) params.set('dominio', '1');

  const [categories, destinations, result] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<Paged<BusinessPublic>>(`/businesses?${params}`, { auth: false, revalidate: 30 }).catch(() => null),
  ]);
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const link = (o: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, category, destination, dominio, ...o })) if (v) p.set(k, v);
    return `/negocios-en-linea${p.size ? `?${p}` : ''}`;
  };

  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Comercio local', ruta: '/negocios' }, { nombre: 'Negocios en línea', ruta: '/negocios-en-linea' }]),
          ...(result?.items.length
            ? [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: result.items.map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/negocios/${b.slug}`), name: b.name })) }]
            : []),
        ]}
      />
      <PageHeader eyebrow="Compra local desde donde estés" title="Negocios en línea de la región">
        Tiendas virtuales y servicios de Villeta, Sasaima y La Vega que venden por internet con su propio dominio: café de origen, panela, artesanías, productos del campo y más, con envíos a tu casa.
      </PageHeader>

      <div className="container-tc relative z-10 -mt-6">
        <form action="/negocios-en-linea" className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end" role="search" aria-label="Buscar negocios en línea">
          {category && <input type="hidden" name="category" value={category} />}
          <div className="flex-1">
            <label htmlFor="q" className="label">¿Qué buscas?</label>
            <input id="q" name="q" defaultValue={q} placeholder="Café, artesanías, mercado a domicilio o un dominio…" className="input" maxLength={80} />
          </div>
          <div className="sm:w-56">
            <label htmlFor="destination" className="label">Municipio de origen</label>
            <select id="destination" name="destination" defaultValue={destination} className="input">
              <option value="">Todos</option>
              {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-tinta">
            <input type="checkbox" name="dominio" value="1" defaultChecked={!!dominio} className="h-4 w-4 accent-naranja-600" />
            Solo dominio verificado
          </label>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>
      </div>

      <section className="container-tc py-10">
        <nav aria-label="Categorías" className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2">
          <Link href={link({ category: null, page: null })} className={cn('chip shrink-0', !category && 'chip-activo')}>Todas</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={link({ category: c.slug, page: null })} className={cn('chip shrink-0', category === c.slug && 'chip-activo')} aria-current={category === c.slug ? 'page' : undefined}>{c.name}</Link>
          ))}
        </nav>

        {!result ? (
          <EmptyState title="No pudimos cargar los negocios en línea">Revisa tu conexión o inténtalo de nuevo en unos minutos.</EmptyState>
        ) : result.items.length ? (
          <>
            <p className="mb-4 text-sm text-pizarra" aria-live="polite">{result.total} {result.total === 1 ? 'negocio en línea' : 'negocios en línea'}</p>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="lista-en-linea">
              {result.items.map((b, i) => <div key={b.id} className="reveal"><BusinessCard business={b} prioridad={i < 3} /></div>)}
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
          <EmptyState title="Aún no hay negocios en línea con esos filtros" action={<Link href="/negocios-en-linea" className="btn-primary">Ver todos</Link>}>
            Pronto verás aquí más tiendas virtuales de la región.
          </EmptyState>
        )}
      </section>

      <section className="container-tc pb-16" aria-labelledby="como-verificamos">
        <h2 id="como-verificamos" className="text-2xl font-bold text-selva-900">Cómo cuidamos tus compras en línea</h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {PASOS.map((p) => (
            <li key={p.titulo} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-anil-100"><p.icon className="h-5 w-5 text-anil-700" aria-hidden /></span>
              <p className="mt-3 font-semibold text-selva-900">{p.titulo}</p>
              <p className="mt-1 text-sm text-pizarra">{p.texto}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-start gap-2 text-xs text-pizarra">
          <Truck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Las compras se hacen en el sitio de cada negocio, que responde por el producto, el envío y la garantía (Ley 1480 de 2011 y derecho de retracto en ventas a distancia, art. 47).
        </p>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-gradient-to-r from-anil-100 via-cielo-100 to-naranja-50 p-8 md:flex-row md:items-center">
          <div>
            <p className="script text-3xl text-anil-700">¿Vendes por internet?</p>
            <p className="text-xl font-bold text-selva-900">Publica tu tienda en línea con los mismos planes que el comercio local</p>
          </div>
          <Link href="/cuenta/negocios/nuevo?enLinea=1" className="btn-miel shrink-0 px-6 py-3" data-testid="publicar-en-linea">
            Publicar mi tienda en línea <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
