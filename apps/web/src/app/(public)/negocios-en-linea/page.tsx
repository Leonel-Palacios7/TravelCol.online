import { par } from '@/lib/i18n/idioma';
import type { Metadata } from 'next';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { getTr, getIdioma } from '@/lib/i18n/server';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Globe, ShieldCheck, Truck } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/lib/i18n/server';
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
  { icon: Globe, titulo: par('Tienen su propio dominio', 'They have their own domain'), texto: par('Cada negocio vende desde su sitio (https://sunegocio.com), no desde una red social prestada.', 'Each business sells from its own site (https://yourbusiness.com), not from a borrowed social network.') },
  { icon: BadgeCheck, titulo: par('Dominio verificado', 'Verified domain'), texto: par('El sello indica que el negocio publicó un registro en el DNS de su dominio: demostró que el sitio es suyo.', 'The badge means the business added a record to its domain’s DNS, proving the site is theirs.') },
  { icon: ShieldCheck, titulo: par('Revisados por TravelCol', 'Reviewed by TravelCol'), texto: par('Aprobamos cada ficha antes de publicarla y puedes reportar un negocio si algo no cuadra.', 'We approve every listing before it goes live, and you can report a business if something seems off.') },
];

export default async function NegociosEnLineaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const tr = await getTr();
  const idioma = await getIdioma();
  const tl = (await getT()).listados;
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
      <PageHeader eyebrow={tl.enLineaAntes} title={tl.enLineaTitulo}>
        {tl.enLineaTexto}
      </PageHeader>

      <div className="container-tc relative z-10 -mt-6">
        <form action="/negocios-en-linea" className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end" role="search" aria-label={tr("Buscar negocios en línea", "Search online businesses")}>
          {category && <input type="hidden" name="category" value={category} />}
          <div className="flex-1">
            <label htmlFor="q" className="label">{tr("¿Qué buscas?", "What are you looking for?")}</label>
            <input id="q" name="q" defaultValue={q} placeholder={tr("Café, artesanías, mercado a domicilio o un dominio…", "Coffee, crafts, grocery delivery or a domain…")} className="input" maxLength={80} />
          </div>
          <div className="sm:w-56">
            <label htmlFor="destination" className="label">{tr("Municipio de origen", "Home town")}</label>
            <select id="destination" name="destination" defaultValue={destination} className="input">
              <option value="">{tr("Todos", "All")}</option>
              {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-tinta">
            <input type="checkbox" name="dominio" value="1" defaultChecked={!!dominio} className="h-4 w-4 accent-naranja-600" />
            {tr("Solo dominio verificado", "Verified domain only")}
          </label>
          <button type="submit" className="btn-primary">{tr("Buscar", "Search")}</button>
        </form>
      </div>

      <section className="container-tc py-10">
        <nav aria-label="Categorías" className="-mx-4 mt-[5px] mb-8 flex gap-2 overflow-x-auto px-4 pb-2">
          <Link href={link({ category: null, page: null })} className={cn('chip shrink-0', !category && 'chip-activo')}>{tr("Todas", "All")}</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={link({ category: c.slug, page: null })} className={cn('chip shrink-0', category === c.slug && 'chip-activo')} aria-current={category === c.slug ? 'page' : undefined}>{nombreCategoria(c, idioma)}</Link>
          ))}
        </nav>

        {!result ? (
          <EmptyState title={tr("No pudimos cargar los negocios en línea", "We couldn’t load the online businesses")}>{tr("Revisa tu conexión o inténtalo de nuevo en unos minutos.", "Check your connection or try again in a few minutes.")}</EmptyState>
        ) : result.items.length ? (
          <>
            <p className="mb-4 text-sm text-pizarra" aria-live="polite">{result.total} {result.total === 1 ? tr('negocio en línea', 'online business') : tr('negocios en línea', 'online businesses')}</p>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="lista-en-linea">
              {result.items.map((b, i) => <div key={b.id} className="reveal"><BusinessCard business={b} prioridad={i < 3} /></div>)}
            </div>
            {pages > 1 && (
              <nav aria-label={tr("Paginación", "Pagination")} className="mt-8 flex items-center justify-center gap-2">
                {page > 1 && <Link className="btn-ghost" href={link({ page: String(page - 1) })}>{tr("Anterior", "Previous")}</Link>}
                <span className="text-sm text-pizarra">{tr(`Página ${page} de ${pages}`, `Page ${page} of ${pages}`)}</span>
                {page < pages && <Link className="btn-ghost" href={link({ page: String(page + 1) })}>{tr("Siguiente", "Next")}</Link>}
              </nav>
            )}
          </>
        ) : (
          <EmptyState title={tr("Aún no hay negocios en línea con esos filtros", "No online businesses match those filters yet")} action={<Link href="/negocios-en-linea" className="btn-primary">{tr("Ver todos", "See all")}</Link>}>
            {tr("Pronto verás aquí más tiendas virtuales de la región.", "More online shops from the region are coming soon.")}
          </EmptyState>
        )}
      </section>

      <section className="container-tc pb-16" aria-labelledby="como-verificamos">
        <h2 id="como-verificamos" className="text-2xl font-bold text-selva-900">{tr("Cómo cuidamos tus compras en línea", "How we protect your online purchases")}</h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {PASOS.map((p) => (
            <li key={p.titulo[0]} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-anil-100"><p.icon className="h-5 w-5 text-anil-700" aria-hidden /></span>
              <p className="mt-3 font-semibold text-selva-900">{tr(p.titulo)}</p>
              <p className="mt-1 text-sm text-pizarra">{tr(p.texto)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-start gap-2 text-xs text-pizarra">
          <Truck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {tr("Las compras se hacen en el sitio de cada negocio, que responde por el producto, el envío y la garantía (Ley 1480 de 2011 y derecho de retracto en ventas a distancia, art. 47).", "Purchases are made on each business’s own site, which is responsible for the product, shipping and warranty (Colombian Law 1480 of 2011 and the right of withdrawal for distance sales, art. 47).")}
        </p>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-gradient-to-r from-anil-100 via-cielo-100 to-naranja-50 p-8 md:flex-row md:items-center">
          <div>
            <p className="script text-3xl text-anil-700">{tr("¿Vendes por internet?", "Do you sell online?")}</p>
            <p className="text-xl font-bold text-selva-900">{tr("Publica tu tienda en línea con los mismos planes que el comercio local", "List your online store on the same plans as local businesses")}</p>
          </div>
          <Link href="/cuenta/negocios/nuevo?enLinea=1" className="btn-miel shrink-0 px-6 py-3" data-testid="publicar-en-linea">
            {tr('Publicar mi tienda en línea', 'List my online store')} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
