import type { Metadata } from 'next';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { todayInBogota } from '@travelcol/contracts';
import Link from 'next/link';
import { Globe, List, Map as MapIcon, Store } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, BusinessPin, BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { MapaNegocios } from '@/components/negocios/MapaNegocios';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/lib/i18n/server';
import { EmptyState } from '@/components/ui/EmptyState';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { VistosRecientes } from '@/components/negocios/VistosRecientes';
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

const ORDENES = [
  { v: '', t: ['Destacados primero', 'Featured first'] },
  { v: 'calificacion', t: ['Mejor calificados', 'Top rated'] },
  { v: 'nombre', t: ['Nombre (A–Z)', 'Name (A–Z)'] },
  { v: 'recientes', t: ['Recién llegados', 'Newest'] },
] as const;

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

export default async function NegociosPage({ searchParams }: { searchParams: Promise<SP> }) {
  const tr = await getTr();
  const idioma = await getIdioma();
  const tl = (await getT()).listados;
  const sp = await searchParams;
  const q = str(sp.q).slice(0, 80);
  const category = str(sp.category);
  const destination = str(sp.destination);
  const page = Math.max(1, Number(str(sp.page)) || 1);
  const abierto = str(sp.abierto) === '1' ? '1' : '';
  const whatsapp = str(sp.whatsapp) === '1' ? '1' : '';
  const calificacion = ['3', '4', '5'].includes(str(sp.calificacion)) ? str(sp.calificacion) : '';
  const orden = ORDENES.some((o) => o.v === str(sp.orden)) ? str(sp.orden) : '';
  const verificado = str(sp.verificado) === '1' ? '1' : '';
  const enLinea = str(sp.enLinea) === '1' ? '1' : '';
  const fecha = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  let llegada = fecha(str(sp.llegada));
  let salida = fecha(str(sp.salida));
  if (!llegada || !salida || salida <= llegada) { llegada = ''; salida = ''; }
  const huespedes = /^([1-9]|[12]\d|30)$/.test(str(sp.huespedes)) ? str(sp.huespedes) : '';
  const hoy = todayInBogota();
  const vista = str(sp.vista) === 'mapa' ? 'mapa' : '';
  const filtrosActivos = [abierto, whatsapp, calificacion, orden, verificado, enLinea, llegada].filter(Boolean).length;

  const params = new URLSearchParams({ page: String(page), pageSize: '12' });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (destination) params.set('destination', destination);
  if (abierto) params.set('abierto', '1');
  if (whatsapp) params.set('whatsapp', '1');
  if (calificacion) params.set('calificacion', calificacion);
  if (orden) params.set('orden', orden);
  if (verificado) params.set('verificado', '1');
  if (enLinea) params.set('enLinea', '1');
  if (llegada) { params.set('llegada', llegada); params.set('salida', salida); if (huespedes) params.set('huespedes', huespedes); }
  const mapaParams = new URLSearchParams();
  if (category) mapaParams.set('category', category);
  if (destination) mapaParams.set('destination', destination);

  const [categories, destinations, result, pins] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<Paged<BusinessPublic>>(`/businesses?${params}`, { auth: false, revalidate: 30 }).catch(() => null),
    vista ? apiGet<BusinessPin[]>(`/businesses/map?${mapaParams}`, { auth: false, revalidate: 60 }).catch(() => []) : Promise.resolve([] as BusinessPin[]),
  ]);
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const link = (o: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const base: Record<string, string> = { q, category, destination, abierto, whatsapp, calificacion, orden, vista, verificado, enLinea, llegada, salida, huespedes };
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
      <PageHeader eyebrow={tl.negociosAntes} title={tl.negociosTitulo}>
        {tl.negociosTexto}
      </PageHeader>

      <div className="container-tc relative z-10 -mt-6">
        <form action="/negocios" className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end" role="search">
          {category && <input type="hidden" name="category" value={category} />}
          <div className="flex-1">
            <label htmlFor="q" className="label">{tr("¿Qué buscas?", "What are you looking for?")}</label>
            <input id="q" name="q" defaultValue={q} placeholder={tr("Pan, droguería, hotel con piscina…", "Bread, pharmacy, hotel with a pool…")} className="input" maxLength={80} />
          </div>
          <div className="sm:w-56">
            <label htmlFor="destination" className="label">{tr("Municipio", "Town")}</label>
            <select id="destination" name="destination" defaultValue={destination} className="input">
              <option value="">{tr("Todos", "All")}</option>
              {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary">{tr("Buscar", "Search")}</button>
          {vista && <input type="hidden" name="vista" value={vista} />}
          <details className="w-full sm:order-last" open={filtrosActivos > 0}>
            <summary className="cursor-pointer text-sm font-semibold text-naranja-700 select-none">
              {tr('Más filtros', 'More filters')}{filtrosActivos ? ` (${filtrosActivos})` : ''}
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex items-center gap-2 rounded-xl bg-selva-50 px-3 py-2.5 text-sm font-medium text-selva-900">
                <input type="checkbox" name="abierto" value="1" defaultChecked={!!abierto} className="h-4 w-4 accent-naranja-600" />
                {tr("Abierto ahora", "Open now")}
              </label>
              <label className="flex items-center gap-2 rounded-xl bg-selva-50 px-3 py-2.5 text-sm font-medium text-selva-900">
                <input type="checkbox" name="whatsapp" value="1" defaultChecked={!!whatsapp} className="h-4 w-4 accent-naranja-600" />
                {tr("Atiende por WhatsApp", "Replies on WhatsApp")}
              </label>
              <label className="flex items-center gap-2 rounded-xl bg-selva-50 px-3 py-2.5 text-sm font-medium text-selva-900">
                <input type="checkbox" name="verificado" value="1" defaultChecked={!!verificado} className="h-4 w-4 accent-naranja-600" />
                {tr("Solo verificados", "Verified only")}
              </label>
              <label className="flex items-center gap-2 rounded-xl bg-selva-50 px-3 py-2.5 text-sm font-medium text-selva-900">
                <input type="checkbox" name="enLinea" value="1" defaultChecked={!!enLinea} className="h-4 w-4 accent-naranja-600" data-testid="filtro-en-linea" />
                {tr("Venden en línea", "Sell online")}
              </label>
              <div>
                <label htmlFor="calificacion" className="sr-only">{tr("Calificación mínima", "Minimum rating")}</label>
                <select id="calificacion" name="calificacion" defaultValue={calificacion} className="input">
                  <option value="">{tr("Cualquier calificación", "Any rating")}</option>
                  <option value="3">{tr("3 estrellas o más", "3 stars or more")}</option>
                  <option value="4">{tr("4 estrellas o más", "4 stars or more")}</option>
                  <option value="5">{tr("Solo 5 estrellas", "5 stars only")}</option>
                </select>
              </div>
              <div>
                <label htmlFor="orden" className="sr-only">{tr("Ordenar por", "Sort by")}</label>
                <select id="orden" name="orden" defaultValue={orden} className="input">
                  {ORDENES.map((o) => <option key={o.v} value={o.v}>{tr(o.t[0], o.t[1])}</option>)}
                </select>
              </div>
            </div>
            <fieldset className="mt-3 grid gap-3 rounded-xl bg-naranja-50/60 p-3 ring-1 ring-naranja-200 sm:grid-cols-[1fr_1fr_8rem]">
              <legend className="px-1 text-sm font-semibold text-selva-900">{tr("Hospedaje con cupo en tus fechas", "Lodging available on your dates")}</legend>
              <div>
                <label htmlFor="llegada" className="label">{tr("Llegada", "Check-in")}</label>
                <input id="llegada" name="llegada" type="date" min={hoy} defaultValue={llegada} className="input" />
              </div>
              <div>
                <label htmlFor="salida" className="label">{tr("Salida", "Check-out")}</label>
                <input id="salida" name="salida" type="date" min={hoy} defaultValue={salida} className="input" />
              </div>
              <div>
                <label htmlFor="huespedes" className="label">{tr("Huéspedes", "Guests")}</label>
                <input id="huespedes" name="huespedes" type="number" min={1} max={30} defaultValue={huespedes || ''} placeholder="2" className="input" />
              </div>
            </fieldset>
          </details>
        </form>
      </div>

      <section className="container-tc py-10">
        <Link href="/negocios-en-linea" className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-anil-100/70 px-5 py-3 text-sm ring-1 ring-anil-500/20 transition hover:bg-anil-100" data-testid="banner-en-linea">
          <span className="min-w-0 text-tinta"><Globe className="mr-2 inline h-4 w-4 align-[-3px] text-anil-700" aria-hidden />{tr('¿Compras desde lejos? Mira los ', 'Shopping from afar? See the region’s ')}<strong>{tr('negocios en línea', 'online businesses')}</strong>{tr(' de la región, con envíos a todo el país.', ', with shipping nationwide.')}</span>
          <span className="shrink-0 font-semibold text-anil-700">{tr('Ver →', 'View →')}</span>
        </Link>
        <VistosRecientes className="mb-8" />
        <nav aria-label={tr("Categorías de comercio", "Business categories")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1.5 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <Link href={link({ category: null, page: null })} className={cn('chip', !category && 'chip-activo')}>
            <Store className="h-4 w-4" aria-hidden />{tr("Todos", "All")}
          </Link>
          {categories.map((c) => (
            <Link key={c.slug} href={link({ category: c.slug, page: null })} className={cn('chip', category === c.slug && 'chip-activo')} aria-current={category === c.slug ? 'page' : undefined}>
              <BusinessIcon icon={c.icon} className="h-4 w-4" />
              {nombreCategoria(c, idioma)}
              <span className="text-xs opacity-70">{c._count.businesses}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          {!result ? (
            <EmptyState title={tr("No pudimos cargar el directorio", "We couldn’t load the directory")}>{tr("Revisa tu conexión o inténtalo de nuevo en unos minutos.", "Check your connection or try again in a few minutes.")}</EmptyState>
          ) : result.items.length ? (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-pizarra" aria-live="polite">
                  {result.total} {result.total === 1 ? tr("comercio encontrado", "business found") : tr("comercios encontrados", "businesses found")}
                  {abierto && tr(" · abiertos ahora", " · open now")}
                  {enLinea && tr(" · venden en línea", " · sell online")}
                </p>
                <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-selva-900/10" role="group" aria-label={tr("Vista", "View")}>
                  <Link href={link({ vista: null, page: null })} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition', !vista ? 'bg-naranja-500 text-tinta' : 'text-pizarra hover:text-selva-900')} aria-current={!vista ? 'true' : undefined}>
                    <List className="h-4 w-4" aria-hidden />{tr('Lista', 'List')}
                  </Link>
                  <Link href={link({ vista: 'mapa', page: null })} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition', vista ? 'bg-naranja-500 text-tinta' : 'text-pizarra hover:text-selva-900')} aria-current={vista ? 'true' : undefined}>
                    <MapIcon className="h-4 w-4" aria-hidden />{tr('Mapa', 'Map')}
                  </Link>
                </div>
              </div>
              {vista && (
                pins.length ? (
                  <MapaNegocios pins={pins} municipio={destination || undefined} className="mb-8" titulo={tr("Mapa de comercios del directorio", "Map of businesses in the directory")} />
                ) : (
                  <p className="mb-8 rounded-xl2 bg-arena p-6 text-center text-sm text-pizarra">{tr("Estos comercios aún no han marcado su ubicación en el mapa.", "These businesses haven’t marked their location on the map yet.")}</p>
                )
              )}
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((b, i) => (
                  <div key={b.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 80}ms` } as React.CSSProperties}>
                    <BusinessCard business={b} prioridad={i < 3} />
                  </div>
                ))}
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
            <EmptyState title={tr("Aún no hay comercios con esos filtros", "No businesses match those filters yet")} action={<Link href="/negocios" className="btn-primary">{tr("Ver todos", "See all")}</Link>}>
              {tr("Prueba otra categoría u otro municipio.", "Try another category or town.")}
            </EmptyState>
          )}
        </div>

        <aside className="reveal mt-14 flex flex-col items-start gap-4 rounded-xl2 bg-gradient-to-br from-anil-100 via-naranja-50 to-miel-100 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="script text-2xl text-naranja-700">{tr("¿Tienes un negocio?", "Own a business?")}</p>
            <h2 className="text-2xl font-bold text-selva-900">{tr("Que los viajeros te encuentren", "Let travelers find you")}</h2>
            <p className="mt-1 max-w-xl text-pizarra">{tr("Publica tu tienda, droguería, panadería u hospedaje gratis o con una mensualidad fija para tener más visibilidad.", "List your shop, pharmacy, bakery or lodging for free or for a flat monthly fee to get more visibility.")}</p>
          </div>
          <Link href="/para-negocios" className="btn-primary shrink-0">{tr("Ver planes", "See plans")}</Link>
        </aside>
      </section>
    </>
  );
}
