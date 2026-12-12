import type { Metadata } from 'next';
import { destinoEnIdioma } from '@/lib/destinos-en';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { getTr, getIdioma } from '@/lib/i18n/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin } from 'lucide-react';
import { apiGet, apiGetOrNull } from '@/lib/api-server';
import type { BusinessCategoryRow, BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { abs, migasJsonLd } from '@/lib/seo';
import { destinoEditorial } from '@/lib/destinos';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';

/**
 * Páginas locales «categoría en municipio» (p. ej. «Droguerías en Villeta»): URL limpia y estable
 * para las búsquedas locales, con enlaces internos a las demás categorías y municipios.
 */
export const revalidate = 300;
type Params = { params: Promise<{ municipio: string; categoria: string }> };

async function load(municipio: string, categoria: string) {
  const [destinos, categorias] = await Promise.all([
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => [] as DestinationRow[]),
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => [] as BusinessCategoryRow[]),
  ]);
  const d = destinos.find((x) => x.slug === municipio);
  const c = categorias.find((x) => x.slug === categoria);
  return d && c ? { d, c, destinos, categorias } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { municipio, categoria } = await params;
  const r = await load(municipio, categoria);
  if (!r) return { title: 'Directorio' };
  const page = await apiGetOrNull<Paged<BusinessPublic>>(`/businesses?destination=${municipio}&category=${categoria}&pageSize=1`, { auth: false, revalidate: 300 });
  const total = page?.total ?? 0;
  const titulo = `${r.c.name} en ${r.d.name}, ${r.d.department}`;
  return {
    title: titulo,
    description: `${total > 0 ? `${total} ${total === 1 ? 'opción' : 'opciones'} de ` : ''}${r.c.name.toLowerCase()} en ${r.d.name}: horario, «abierto ahora», dirección, WhatsApp y reseñas. ${r.c.description}`,
    alternates: { canonical: `/directorio/${municipio}/${categoria}` },
    openGraph: { title: titulo, url: `/directorio/${municipio}/${categoria}` },
    // Sin negocios la página sería contenido vacío: se muestra, pero no se indexa.
    robots: total > 0 ? undefined : { index: false, follow: true },
  };
}

export default async function DirectorioLocal({ params }: Params) {
  const { municipio, categoria } = await params;
  const r = await load(municipio, categoria);
  if (!r) notFound();
  const { d, c, destinos, categorias } = r;
  const page = await apiGetOrNull<Paged<BusinessPublic>>(`/businesses?destination=${d.slug}&category=${c.slug}&pageSize=24`, { auth: false, revalidate: 60 });
  const items = page?.items ?? [];
  const tr = await getTr();
  const idioma = await getIdioma();
  const ed = destinoEnIdioma(d.slug, destinoEditorial(d.slug), idioma);
  const cn = nombreCategoria(c, idioma);
  const ruta = `/directorio/${d.slug}/${c.slug}`;

  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: d.name, ruta: `/destinos/${d.slug}` },
            { nombre: c.name, ruta },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: `${c.name} en ${d.name}`,
            url: abs(ruta),
            numberOfItems: items.length,
            itemListElement: items.map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/negocios/${b.slug}`), name: b.name })),
          },
        ]}
      />
      <PageHeader eyebrow={tr(`Comercio local en ${d.name}`, `Local businesses in ${d.name}`)} title={tr(`${cn} en ${d.name}`, `${cn} in ${d.name}`)}>
        {idioma === 'es' ? `${c.description} ` : ''}{tr('Revisa el horario, si está abierto ahora, la dirección y escríbeles por WhatsApp antes de salir.', 'Check the hours, whether it is open now and the address, and message them on WhatsApp before you go.')}
        {ed.desdeBogota && <span className="mt-2 flex items-center gap-1 text-sm"><MapPin className="h-4 w-4 text-naranja-700" aria-hidden />{d.name}, {d.department} · {ed.desdeBogota}</span>}
      </PageHeader>

      <section className="container-tc py-10">
        {items.length > 0 ? (
          <>
            <p className="text-sm text-pizarra">{page!.total} {tr(page!.total === 1 ? 'negocio' : 'negocios', page!.total === 1 ? 'business' : 'businesses')} · {tr('primero los planes destacados', 'featured plans first')}</p>
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((b, i) => (
                <div key={b.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 100}ms` } as React.CSSProperties}><BusinessCard business={b} prioridad={i < 3} /></div>
              ))}
            </div>
            {page!.total > items.length && (
              <p className="mt-6"><Link href={`/negocios?destination=${d.slug}&category=${c.slug}`} className="btn-ghost">{tr(`Ver los ${page!.total} en el directorio`, `See all ${page!.total} in the directory`)} <ArrowRight className="h-4 w-4" aria-hidden /></Link></p>
            )}
          </>
        ) : (
          <EmptyState title={tr(`Aún no hay ${cn.toLowerCase()} publicados en ${d.name}`, `No ${cn.toLowerCase()} listed in ${d.name} yet`)} action={<Link href="/para-negocios" className="btn-miel">{tr("Publica tu negocio", "List your business")}</Link>}>
            {tr("¿Tienes uno? Publícalo con una mensualidad fija y aparece aquí.", "Have one? List it for a fixed monthly fee and appear here.")}
          </EmptyState>
        )}

        <nav aria-label={tr(`Otros negocios en ${d.name}`, `Other businesses in ${d.name}`)} className="mt-14">
          <h2 className="text-lg font-semibold text-selva-900">{tr(`Otros negocios en ${d.name}`, `Other businesses in ${d.name}`)}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {categorias.filter((x) => x.slug !== c.slug).map((x) => (
              <li key={x.slug}><Link href={`/directorio/${d.slug}/${x.slug}`} className="chip whitespace-normal"><BusinessIcon icon={x.icon} className="h-4 w-4 text-naranja-600" />{nombreCategoria(x, idioma)}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label={tr(`${cn} en otros municipios`, `${cn} in other towns`)} className="mt-8">
          <h2 className="text-lg font-semibold text-selva-900">{tr(`${cn} en otros municipios`, `${cn} in other towns`)}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {destinos.filter((x) => x.slug !== d.slug).map((x) => (
              <li key={x.slug}><Link href={`/directorio/${x.slug}/${c.slug}`} className="chip whitespace-normal"><MapPin className="h-4 w-4 text-naranja-600" aria-hidden />{tr(`${cn} en ${x.name}`, `${cn} in ${x.name}`)}</Link></li>
            ))}
          </ul>
        </nav>
      </section>
    </>
  );
}
