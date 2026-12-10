import type { Metadata } from 'next';
import { par, type Tr } from '@/lib/i18n/idioma';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { getTr, getIdioma } from '@/lib/i18n/server';
import Link from 'next/link';
import type { Paginated, ServiceCardDto } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import type { CategoryRow, DestinationRow } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/lib/i18n/server';
import { SearchBar } from '@/components/catalog/SearchBar';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { EmptyState } from '@/components/ui/EmptyState';

export const metadata: Metadata = {
  title: 'Experiencias turísticas',
  description: 'Busca y reserva experiencias turísticas en Colombia: caminatas, aventura, cultura, fincas y naturaleza.',
  alternates: { canonical: '/experiencias' },
};

type SP = Record<string, string | string[] | undefined>;
const ALLOWED = ['q', 'destination', 'category', 'minPrice', 'maxPrice', 'date', 'participants', 'duration', 'rating', 'family', 'cancellation', 'offer', 'rnt', 'sort', 'page'] as const;

const DURACIONES = [
  { v: 'corta', t: par('Hasta 3 horas', 'Up to 3 hours') },
  { v: 'medio-dia', t: par('Medio día (3 a 6 h)', 'Half day (3 to 6 h)') },
  { v: 'dia-completo', t: par('Día completo', 'Full day') },
  { v: 'varios-dias', t: par('Varios días', 'Several days') },
] as const;
const CANCELACION = [
  { v: 'FLEXIBLE', t: par('Flexible', 'Flexible') },
  { v: 'MODERATE', t: par('Moderada', 'Moderate') },
  { v: 'STRICT', t: par('Estricta', 'Strict') },
] as const;
/** Texto de cada filtro activo, para mostrarlos como etiquetas que se pueden quitar. */
const etiquetas = (tr: Tr): Record<string, (v: string) => string> => ({
  q: (v) => `“${v}”`,
  minPrice: (v) => tr(`Desde $${Number(v).toLocaleString('es-CO')}`, `From $${Number(v).toLocaleString('es-CO')}`),
  maxPrice: (v) => tr(`Hasta $${Number(v).toLocaleString('es-CO')}`, `Up to $${Number(v).toLocaleString('es-CO')}`),
  duration: (v) => { const d = DURACIONES.find((x) => x.v === v); return d ? tr(d.t) : v; },
  rating: (v) => tr(`${v}+ estrellas`, `${v}+ stars`),
  family: () => tr("Apta para niños", "Kid-friendly"),
  cancellation: (v) => { const c = CANCELACION.find((x) => x.v === v); return tr(`Cancelación ${c ? tr(c.t).toLowerCase() : v}`, `${c ? tr(c.t) : v} cancellation`); },
  offer: () => tr("En oferta", "On sale"),
  rnt: () => tr("RNT verificado", "Verified RNT"),
});

export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const tr = await getTr();
  const idioma = await getIdioma();
  const ETIQUETA = etiquetas(tr);
  const tl = (await getT()).listados;
  const sp = await searchParams;
  const params = new URLSearchParams();
  for (const k of ALLOWED) {
    const v = sp[k];
    if (typeof v === 'string' && v) params.set(k, v);
  }
  params.set('pageSize', '12');

  let result: Paginated<ServiceCardDto> | null = null;
  let failed = false;
  const [destinations, categories] = await Promise.all([
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<CategoryRow[]>('/categories', { auth: false, revalidate: 300 }).catch(() => []),
  ]);
  try {
    result = await apiGet<Paginated<ServiceCardDto>>(`/services?${params}`, { auth: false, revalidate: 30 });
  } catch {
    failed = true;
  }
  const page = result?.page ?? 1;
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const link = (overrides: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    p.delete('pageSize');
    for (const [k, v] of Object.entries(overrides)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    return `/experiencias${p.size ? `?${p}` : ''}`;
  };
  const sort = typeof sp.sort === 'string' ? sp.sort : 'relevance';
  const val = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const activos = Object.keys(ETIQUETA).filter((k) => val(k));
  const chip = (activo: boolean) => (activo ? 'chip chip-activo' : 'chip');

  return (
    <>
      <PageHeader eyebrow={tl.expAntes} title={tl.expTitulo}>
        {tl.expTexto}
      </PageHeader>
      <div className="container-tc -mt-6 relative z-10">
        <SearchBar
          compact
          destinations={destinations}
          categories={categories}
          initial={{
            destination: typeof sp.destination === 'string' ? sp.destination : '',
            category: typeof sp.category === 'string' ? sp.category : '',
            date: typeof sp.date === 'string' ? sp.date : '',
            participants: typeof sp.participants === 'string' ? sp.participants : '',
            q: typeof sp.q === 'string' ? sp.q : '',
          }}
        />
      </div>
      <section className="container-tc py-10">
        <div className="flex flex-col gap-4 lg:flex-row">
          <aside className="lg:w-60 lg:shrink-0" aria-label={tr("Filtros", "Filters")}>
            <form action="/experiencias" className="card space-y-4 p-5">
              {(['destination', 'category', 'date', 'participants'] as const).map((k) =>
                typeof sp[k] === 'string' && sp[k] ? <input key={k} type="hidden" name={k} value={sp[k] as string} /> : null,
              )}
              <div>
                <label htmlFor="q" className="label">{tr("Palabra clave", "Keyword")}</label>
                <input id="q" name="q" defaultValue={typeof sp.q === 'string' ? sp.q : ''} placeholder="Cascada, panela…" className="input" maxLength={80} />
              </div>
              <fieldset>
                <legend className="label">{tr("Precio por persona (COP)", "Price per person (COP)")}</legend>
                <div className="flex gap-2">
                  <input aria-label={tr("Precio mínimo", "Minimum price")} name="minPrice" type="number" min={0} step={1000} defaultValue={val('minPrice')} placeholder={tr("Mín.", "Min.")} className="input" />
                  <input aria-label={tr("Precio máximo", "Maximum price")} name="maxPrice" type="number" min={0} step={1000} defaultValue={val('maxPrice')} placeholder={tr("Máx.", "Max.")} className="input" />
                </div>
              </fieldset>
              <fieldset>
                <legend className="label">{tr("Duración", "Duration")}</legend>
                <div className="space-y-1.5 text-sm">
                  <label className="flex items-center gap-2"><input type="radio" name="duration" value="" defaultChecked={!val('duration')} className="accent-naranja-600" />{tr("Cualquiera", "Any")}</label>
                  {DURACIONES.map((d) => (
                    <label key={d.v} className="flex items-center gap-2"><input type="radio" name="duration" value={d.v} defaultChecked={val('duration') === d.v} className="accent-naranja-600" />{tr(d.t)}</label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="rating" className="label">{tr("Calificación mínima", "Minimum rating")}</label>
                <select id="rating" name="rating" defaultValue={val('rating')} className="input">
                  <option value="">{tr("Todas", "All")}</option>
                  <option value="4">{tr("4 estrellas o más", "4 stars or more")}</option>
                  <option value="3">{tr("3 estrellas o más", "3 stars or more")}</option>
                </select>
              </div>
              <div>
                <label htmlFor="cancellation" className="label">{tr("Política de cancelación", "Cancellation policy")}</label>
                <select id="cancellation" name="cancellation" defaultValue={val('cancellation')} className="input">
                  <option value="">{tr("Cualquiera", "Any")}</option>
                  {CANCELACION.map((c) => <option key={c.v} value={c.v}>{tr(c.t)}</option>)}
                </select>
              </div>
              <fieldset className="space-y-2 text-sm">
                <legend className="label">{tr("Más filtros", "More filters")}</legend>
                <label className="flex items-center gap-2"><input type="checkbox" name="offer" value="1" defaultChecked={val('offer') === '1'} className="h-4 w-4 accent-naranja-600" />{tr("Solo en oferta", "On sale only")}</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="family" value="1" defaultChecked={val('family') === '1'} className="h-4 w-4 accent-naranja-600" />{tr("Apta para niños", "Kid-friendly")}</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="rnt" value="1" defaultChecked={val('rnt') === '1'} className="h-4 w-4 accent-naranja-600" />{tr("Anfitrión con RNT verificado", "Host with verified RNT")}</label>
              </fieldset>
              <div>
                <label htmlFor="sort" className="label">{tr("Ordenar por", "Sort by")}</label>
                <select id="sort" name="sort" defaultValue={sort} className="input">
                  <option value="relevance">{tr("Recomendadas", "Recommended")}</option>
                  <option value="rating">{tr("Mejor calificadas", "Top rated")}</option>
                  <option value="price_asc">{tr("Menor precio", "Lowest price")}</option>
                  <option value="price_desc">{tr("Mayor precio", "Highest price")}</option>
                  <option value="newest">{tr("Más recientes", "Newest")}</option>
                </select>
              </div>
              <button className="btn-primary w-full" type="submit">{tr("Aplicar filtros", "Apply filters")}</button>
              <Link href="/experiencias" className="block text-center text-sm text-pizarra underline">{tr("Limpiar todo", "Clear all")}</Link>
            </form>
          </aside>
          <div className="flex-1">
            <nav aria-label={tr("Filtros rápidos", "Quick filters")} className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pt-1.5 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              <Link href={link({ offer: val('offer') ? null : '1', page: null })} className={chip(!!val('offer'))}>{tr("En oferta", "On sale")}</Link>
              <Link href={link({ duration: val('duration') === 'corta' ? null : 'corta', page: null })} className={chip(val('duration') === 'corta')}>{tr("Hasta 3 horas", "Up to 3 hours")}</Link>
              <Link href={link({ duration: val('duration') === 'dia-completo' ? null : 'dia-completo', page: null })} className={chip(val('duration') === 'dia-completo')}>{tr("Día completo", "Full day")}</Link>
              <Link href={link({ family: val('family') ? null : '1', page: null })} className={chip(!!val('family'))}>{tr("Apta para niños", "Kid-friendly")}</Link>
              <Link href={link({ rating: val('rating') === '4' ? null : '4', page: null })} className={chip(val('rating') === '4')}>{tr("4 estrellas o más", "4 stars or more")}</Link>
              <Link href={link({ cancellation: val('cancellation') === 'FLEXIBLE' ? null : 'FLEXIBLE', page: null })} className={chip(val('cancellation') === 'FLEXIBLE')}>{tr("Cancelación flexible", "Flexible cancellation")}</Link>
              {categories.slice(0, 6).map((c) => (
                <Link key={c.slug} href={link({ category: val('category') === c.slug ? null : c.slug, page: null })} className={chip(val('category') === c.slug)}>{nombreCategoria(c, idioma)}</Link>
              ))}
            </nav>
            {activos.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" data-testid="filtros-activos">
                <span className="text-pizarra">{tr("Filtrando por:", "Filtering by:")}</span>
                {activos.map((k) => (
                  <Link key={k} href={link({ [k]: null, page: null })} className="inline-flex items-center gap-1 rounded-full bg-naranja-100 px-3 py-1 font-medium text-tinta hover:bg-naranja-200" aria-label={tr(`Quitar filtro ${ETIQUETA[k]?.(val(k))}`, `Remove filter ${ETIQUETA[k]?.(val(k))}`)}>
                    {ETIQUETA[k]?.(val(k))} <span aria-hidden>✕</span>
                  </Link>
                ))}
              </div>
            )}
            {failed ? (
              <EmptyState title={tr("No pudimos cargar las experiencias", "We couldn’t load the experiences")}>{tr("Revisa tu conexión o inténtalo de nuevo en unos minutos.", "Check your connection or try again in a few minutes.")}</EmptyState>
            ) : result && result.items.length > 0 ? (
              <>
                <p className="mb-4 text-sm text-pizarra" aria-live="polite">
                  {result.total} {result.total === 1 ? tr("experiencia encontrada", "experience found") : tr("experiencias encontradas", "experiences found")}
                </p>
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {result.items.map((s) => (
                    <ServiceCard key={s.id} service={s} />
                  ))}
                </div>
                {pages > 1 && (
                  <nav aria-label="Paginación" className="mt-8 flex items-center justify-center gap-2">
                    {page > 1 && <Link className="btn-ghost" href={link({ page: String(page - 1) })}>{tr("Anterior", "Previous")}</Link>}
                    <span className="text-sm text-pizarra">{tr(`Página ${page} de ${pages}`, `Page ${page} of ${pages}`)}</span>
                    {page < pages && <Link className="btn-ghost" href={link({ page: String(page + 1) })}>{tr("Siguiente", "Next")}</Link>}
                  </nav>
                )}
              </>
            ) : (
              <EmptyState title={tr("No hay experiencias con esos filtros", "No experiences match those filters")} action={<Link href="/experiencias" className="btn-primary">{tr("Ver todas", "See all")}</Link>}>
                {tr("Prueba otra fecha, otra categoría o quita el filtro de precio.", "Try another date or category, or remove the price filter.")}
              </EmptyState>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
