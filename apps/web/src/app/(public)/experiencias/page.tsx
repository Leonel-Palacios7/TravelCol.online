import type { Metadata } from 'next';
import Link from 'next/link';
import type { Paginated, ServiceCardDto } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import type { CategoryRow, DestinationRow } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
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
  { v: 'corta', t: 'Hasta 3 horas' },
  { v: 'medio-dia', t: 'Medio día (3 a 6 h)' },
  { v: 'dia-completo', t: 'Día completo' },
  { v: 'varios-dias', t: 'Varios días' },
] as const;
const CANCELACION = [
  { v: 'FLEXIBLE', t: 'Flexible' },
  { v: 'MODERATE', t: 'Moderada' },
  { v: 'STRICT', t: 'Estricta' },
] as const;
/** Texto de cada filtro activo, para mostrarlos como etiquetas que se pueden quitar. */
const ETIQUETA: Record<string, (v: string) => string> = {
  q: (v) => `“${v}”`,
  minPrice: (v) => `Desde $${Number(v).toLocaleString('es-CO')}`,
  maxPrice: (v) => `Hasta $${Number(v).toLocaleString('es-CO')}`,
  duration: (v) => DURACIONES.find((d) => d.v === v)?.t ?? v,
  rating: (v) => `${v}+ estrellas`,
  family: () => 'Apta para niños',
  cancellation: (v) => `Cancelación ${CANCELACION.find((c) => c.v === v)?.t.toLowerCase() ?? v}`,
  offer: () => 'En oferta',
  rnt: () => 'RNT verificado',
};

export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<SP> }) {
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
      <PageHeader eyebrow="Explora" title="Experiencias en Colombia">
        Precios en pesos colombianos (COP) por persona. Disponibilidad confirmada al reservar.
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
          <aside className="lg:w-60 lg:shrink-0" aria-label="Filtros">
            <form action="/experiencias" className="card space-y-4 p-5">
              {(['destination', 'category', 'date', 'participants'] as const).map((k) =>
                typeof sp[k] === 'string' && sp[k] ? <input key={k} type="hidden" name={k} value={sp[k] as string} /> : null,
              )}
              <div>
                <label htmlFor="q" className="label">Palabra clave</label>
                <input id="q" name="q" defaultValue={typeof sp.q === 'string' ? sp.q : ''} placeholder="Cascada, panela…" className="input" maxLength={80} />
              </div>
              <fieldset>
                <legend className="label">Precio por persona (COP)</legend>
                <div className="flex gap-2">
                  <input aria-label="Precio mínimo" name="minPrice" type="number" min={0} step={1000} defaultValue={val('minPrice')} placeholder="Mín." className="input" />
                  <input aria-label="Precio máximo" name="maxPrice" type="number" min={0} step={1000} defaultValue={val('maxPrice')} placeholder="Máx." className="input" />
                </div>
              </fieldset>
              <fieldset>
                <legend className="label">Duración</legend>
                <div className="space-y-1.5 text-sm">
                  <label className="flex items-center gap-2"><input type="radio" name="duration" value="" defaultChecked={!val('duration')} className="accent-naranja-600" />Cualquiera</label>
                  {DURACIONES.map((d) => (
                    <label key={d.v} className="flex items-center gap-2"><input type="radio" name="duration" value={d.v} defaultChecked={val('duration') === d.v} className="accent-naranja-600" />{d.t}</label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="rating" className="label">Calificación mínima</label>
                <select id="rating" name="rating" defaultValue={val('rating')} className="input">
                  <option value="">Todas</option>
                  <option value="4">4 estrellas o más</option>
                  <option value="3">3 estrellas o más</option>
                </select>
              </div>
              <div>
                <label htmlFor="cancellation" className="label">Política de cancelación</label>
                <select id="cancellation" name="cancellation" defaultValue={val('cancellation')} className="input">
                  <option value="">Cualquiera</option>
                  {CANCELACION.map((c) => <option key={c.v} value={c.v}>{c.t}</option>)}
                </select>
              </div>
              <fieldset className="space-y-2 text-sm">
                <legend className="label">Más filtros</legend>
                <label className="flex items-center gap-2"><input type="checkbox" name="offer" value="1" defaultChecked={val('offer') === '1'} className="h-4 w-4 accent-naranja-600" />Solo en oferta</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="family" value="1" defaultChecked={val('family') === '1'} className="h-4 w-4 accent-naranja-600" />Apta para niños</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="rnt" value="1" defaultChecked={val('rnt') === '1'} className="h-4 w-4 accent-naranja-600" />Anfitrión con RNT verificado</label>
              </fieldset>
              <div>
                <label htmlFor="sort" className="label">Ordenar por</label>
                <select id="sort" name="sort" defaultValue={sort} className="input">
                  <option value="relevance">Recomendadas</option>
                  <option value="rating">Mejor calificadas</option>
                  <option value="price_asc">Menor precio</option>
                  <option value="price_desc">Mayor precio</option>
                  <option value="newest">Más recientes</option>
                </select>
              </div>
              <button className="btn-primary w-full" type="submit">Aplicar filtros</button>
              <Link href="/experiencias" className="block text-center text-sm text-pizarra underline">Limpiar todo</Link>
            </form>
          </aside>
          <div className="flex-1">
            <nav aria-label="Filtros rápidos" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pt-1.5 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              <Link href={link({ offer: val('offer') ? null : '1', page: null })} className={chip(!!val('offer'))}>En oferta</Link>
              <Link href={link({ duration: val('duration') === 'corta' ? null : 'corta', page: null })} className={chip(val('duration') === 'corta')}>Hasta 3 horas</Link>
              <Link href={link({ duration: val('duration') === 'dia-completo' ? null : 'dia-completo', page: null })} className={chip(val('duration') === 'dia-completo')}>Día completo</Link>
              <Link href={link({ family: val('family') ? null : '1', page: null })} className={chip(!!val('family'))}>Apta para niños</Link>
              <Link href={link({ rating: val('rating') === '4' ? null : '4', page: null })} className={chip(val('rating') === '4')}>4 estrellas o más</Link>
              <Link href={link({ cancellation: val('cancellation') === 'FLEXIBLE' ? null : 'FLEXIBLE', page: null })} className={chip(val('cancellation') === 'FLEXIBLE')}>Cancelación flexible</Link>
              {categories.slice(0, 6).map((c) => (
                <Link key={c.slug} href={link({ category: val('category') === c.slug ? null : c.slug, page: null })} className={chip(val('category') === c.slug)}>{c.name}</Link>
              ))}
            </nav>
            {activos.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" data-testid="filtros-activos">
                <span className="text-pizarra">Filtrando por:</span>
                {activos.map((k) => (
                  <Link key={k} href={link({ [k]: null, page: null })} className="inline-flex items-center gap-1 rounded-full bg-naranja-100 px-3 py-1 font-medium text-tinta hover:bg-naranja-200" aria-label={`Quitar filtro ${ETIQUETA[k]?.(val(k))}`}>
                    {ETIQUETA[k]?.(val(k))} <span aria-hidden>✕</span>
                  </Link>
                ))}
              </div>
            )}
            {failed ? (
              <EmptyState title="No pudimos cargar las experiencias">Revisa tu conexión o inténtalo de nuevo en unos minutos.</EmptyState>
            ) : result && result.items.length > 0 ? (
              <>
                <p className="mb-4 text-sm text-pizarra" aria-live="polite">
                  {result.total} {result.total === 1 ? 'experiencia encontrada' : 'experiencias encontradas'}
                </p>
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {result.items.map((s) => (
                    <ServiceCard key={s.id} service={s} />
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
              <EmptyState title="No hay experiencias con esos filtros" action={<Link href="/experiencias" className="btn-primary">Ver todas</Link>}>
                Prueba otra fecha, otra categoría o quita el filtro de precio.
              </EmptyState>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
