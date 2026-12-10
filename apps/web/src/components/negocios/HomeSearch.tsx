'use client';

import { useState } from 'react';
import { Compass, MapPin, Search, Store } from 'lucide-react';
import { SearchBar } from '@/components/catalog/SearchBar';
import { cn } from '@/lib/cn';
import { useT } from '@/components/preferencias/Preferencias';

interface Option {
  slug: string;
  name: string;
}

/**
 * Buscador del inicio con pestañas (como Booking): primero los negocios de cada municipio y,
 * en segundo plano, las experiencias turísticas.
 */
export function HomeSearch({ destinations, businessCategories, experienceCategories }: { destinations: Option[]; businessCategories: Option[]; experienceCategories: Option[] }) {
  const [tab, setTab] = useState<'negocios' | 'experiencias'>('negocios');
  const t = useT();
  const field = 'flex items-center gap-3 rounded-2xl px-4 py-3 hover:bg-naranja-50 focus-within:bg-naranja-50';
  const control = 'w-full bg-transparent text-sm font-medium text-selva-900 focus:outline-none';
  const pestana = (id: typeof tab, label: string, Icon: typeof Store) => (
    <button
      type="button"
      role="tab"
      id={`tab-${id}`}
      aria-selected={tab === id}
      aria-controls={`panel-${id}`}
      onClick={() => setTab(id)}
      className={cn(
        'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-miel-300',
        tab === id ? 'bg-white text-selva-900 shadow-sm' : 'text-white/90 hover:bg-white/15 hover:text-white',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );

  return (
    <div>
      {/* Pestañas como control segmentado, separadas del buscador: bordes limpios y alineados. */}
      <div role="tablist" aria-label={t('Qué quieres buscar')} className="mb-3 inline-flex gap-1 rounded-full bg-selva-950/35 p-1 ring-1 ring-white/20 backdrop-blur-md">
        {pestana('negocios', t('Negocios y servicios'), Store)}
        {pestana('experiencias', t('Experiencias'), Compass)}
      </div>
      <div id="panel-negocios" role="tabpanel" aria-labelledby="tab-negocios" hidden={tab !== 'negocios'}>
        <form action="/negocios" role="search" aria-label={t('Buscar negocios')} className="grid gap-1 rounded-3xl bg-white p-2 shadow-suave sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:p-3">
          <label className={field}>
            <Search className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-xs text-pizarra">{t('¿Qué necesitas?')}</span>
              <input name="q" maxLength={80} placeholder={t('Droguería, pan, hotel con piscina…')} className={control} />
            </span>
          </label>
          <label className={field}>
            <MapPin className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-xs text-pizarra">{t('Municipio')}</span>
              <select name="destination" defaultValue="" className={control}>
                <option value="">{t('Todos')}</option>
                {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
              </select>
            </span>
          </label>
          <label className={field}>
            <Store className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-xs text-pizarra">{t('Tipo de negocio')}</span>
              <select name="category" defaultValue="" className={control}>
                <option value="">{t('Todos')}</option>
                {businessCategories.map((c) => <option key={c.slug} value={c.slug}>{t(c.name)}</option>)}
              </select>
            </span>
          </label>
          <button type="submit" className="btn-primary h-full min-h-12 px-7 sm:col-span-2 lg:col-span-1">
            <Search className="h-4 w-4" aria-hidden /> {t('Buscar')}
          </button>
        </form>
      </div>
      <div id="panel-experiencias" role="tabpanel" aria-labelledby="tab-experiencias" hidden={tab !== 'experiencias'}>
        <SearchBar destinations={destinations} categories={experienceCategories} />
      </div>
    </div>
  );
}
