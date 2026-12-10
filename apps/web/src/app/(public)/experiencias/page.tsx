import type { Metadata } from 'next';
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
const ALLOWED = ['q', 'destination', 'category', 'minPrice', 'maxPrice', 'date', 'participants', 'duration', 'cancellation', 'deals', 'kids', 'rnt', 'sort', 'page'] as const;
const val = (sp: SP, k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');

export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const t = await getT();
  const tr = await getT();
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

  return (
    <>
      <PageHeader eyebrow={tr('Explora')} title={tr('Experiencias en Colombia')}>
        {tr('Precios en pesos colombianos (COP) por persona. Disponibilidad confirmada al reservar.')}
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
          <aside className="lg:w-60 lg:shrink-0" aria-label={tr('Filtros')}>
            <form action="/experiencias" className="card space-y-4 p-5">
              {(['date', 'participants'] as const).map((k) =>
                typeof sp[k] === 'string' && sp[k] ? <input key={k} type="hidden" name={k} value={sp[k] as string} /> : null,
              )}
              <div>
                <label htmlFor="q" className="label">{tr('Palabra clave')}</label>
                <input id="q" name="q" defaultValue={typeof sp.q === 'string' ? sp.q : ''} placeholder={tr('Cascada, panela…')} className="input" maxLength={80} />
              </div>
              <fieldset>
                <legend className="label">{tr('Precio por persona (COP)')}</legend>
                <div className="flex gap-2">
                  <input aria-label={tr('Precio mínimo')} name="minPrice" type="number" min={0} step={1000} defaultValue={typeof sp.minPrice === 'string' ? sp.minPrice : ''} placeholder={tr('Mín.')} className="input" />
                  <input aria-label={tr('Precio máximo')} name="maxPrice" type="number" min={0} step={1000} defaultValue={typeof sp.maxPrice === 'string' ? sp.maxPrice : ''} placeholder={tr('Máx.')} className="input" />
                </div>
              </fieldset>
              <div>
                <label htmlFor="f-destination" className="label">{tr('Municipio')}</label>
                <select id="f-destination" name="destination" defaultValue={val(sp, 'destination')} className="input">
                  <option value="">{t('Todos')}</option>
                  {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="f-category" className="label">{tr('Tipo de experiencia')}</label>
                <select id="f-category" name="category" defaultValue={val(sp, 'category')} className="input">
                  <option value="">Todas</option>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{tr(c.name)}</option>)}
                </select>
              </div>
              <fieldset>
                <legend className="label">{tr('Duración')}</legend>
                <div className="grid gap-1.5 text-sm">
                  {([['', 'Cualquiera'], ['short', 'Hasta 2 h'], ['medium', '2 a 4 h'], ['long', 'Más de 4 h']] as const).map(([v, t]) => (
                    <label key={v || 'todas'} className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 ring-1 ring-selva-900/10 has-checked:bg-naranja-50 has-checked:ring-naranja-500">
                      <input type="radio" name="duration" value={v} defaultChecked={val(sp, 'duration') === v} className="accent-naranja-600" />{tr(t)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="f-cancel" className="label">{tr('Cancelación')}</label>
                <select id="f-cancel" name="cancellation" defaultValue={val(sp, 'cancellation')} className="input">
                  <option value="">Cualquiera</option>
                  <option value="FLEXIBLE">Flexible</option>
                  <option value="MODERATE">Moderada</option>
                  <option value="STRICT">Estricta</option>
                </select>
              </div>
              <fieldset className="space-y-2 text-sm">
                <legend className="label">{tr('Solo mostrar')}</legend>
                {([['deals', 'Con descuento'], ['kids', 'Aptas para niños'], ['rnt', 'Anfitrión con RNT verificado']] as const).map(([k, t]) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" name={k} value="1" defaultChecked={val(sp, k) === '1'} className="h-4 w-4 accent-naranja-600" />{tr(t)}
                  </label>
                ))}
              </fieldset>
              <div>
                <label htmlFor="sort" className="label">{tr('Ordenar por')}</label>
                <select id="sort" name="sort" defaultValue={sort} className="input">
                  <option value="relevance">{tr('Recomendadas')}</option>
                  <option value="price_asc">{tr('Menor precio')}</option>
                  <option value="price_desc">{tr('Mayor precio')}</option>
                  <option value="newest">{tr('Más recientes')}</option>
                  <option value="discount">{tr('Mayor descuento')}</option>
                  <option value="duration_asc">{tr('Más cortas primero')}</option>
                </select>
              </div>
              <button className="btn-primary w-full" type="submit">{tr('Aplicar filtros')}</button>
              <Link href="/experiencias" className="block text-center text-sm text-pizarra underline">{tr('Limpiar todo')}</Link>
            </form>
          </aside>
          <div className="flex-1">
            {failed ? (
              <EmptyState title={tr('No pudimos cargar las experiencias')}>{t('Revisa tu conexión o inténtalo de nuevo en unos minutos.')}</EmptyState>
            ) : result && result.items.length > 0 ? (
              <>
                <p className="mb-4 text-sm text-pizarra" aria-live="polite">
                  {result.total} {tr(result.total === 1 ? t('experiencia encontrada') : t('experiencias encontradas'))}
                </p>
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {result.items.map((s) => (
                    <ServiceCard key={s.id} service={s} />
                  ))}
                </div>
                {pages > 1 && (
                  <nav aria-label={t('Paginación')} className="mt-8 flex items-center justify-center gap-2">
                    {page > 1 && <Link className="btn-ghost" href={link({ page: String(page - 1) })}>{t('Anterior')}</Link>}
                    <span className="text-sm text-pizarra">{tr('Página {page} de {pages}', { page, pages })}</span>
                    {page < pages && <Link className="btn-ghost" href={link({ page: String(page + 1) })}>{t('Siguiente')}</Link>}
                  </nav>
                )}
              </>
            ) : (
              <EmptyState title={tr('No hay experiencias con esos filtros')} action={<Link href="/experiencias" className="btn-primary">{tr('Ver todas')}</Link>}>
                {tr('Prueba otra fecha, otra categoría o quita el filtro de precio.')}
              </EmptyState>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
