'use client';

import { useState } from 'react';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { Compass, MapPin, Search, Store } from 'lucide-react';
import { SearchBar } from '@/components/catalog/SearchBar';
import { cn } from '@/lib/cn';
import { useT, useIdioma } from '@/lib/i18n/cliente';

interface Option {
  slug: string;
  name: string;
}

/**
 * Buscador del inicio con pestañas (como Booking): primero los negocios de cada municipio y,
 * en segundo plano, las experiencias turísticas.
 */
export function HomeSearch({ destinations, businessCategories, experienceCategories, conExperiencias = true }: { destinations: Option[]; businessCategories: Option[]; experienceCategories: Option[]; conExperiencias?: boolean }) {
  const [tab, setTab] = useState<'negocios' | 'experiencias'>('negocios');
  const t = useT().buscador;
  const idioma = useIdioma();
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
        'inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-all duration-300 sm:flex-none sm:px-5',
        tab === id ? 'bg-white text-selva-900 shadow-sm ring-1 ring-selva-900/5' : 'text-pizarra hover:text-selva-900',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );

  return (
    // Una sola tarjeta: pestañas tipo "segmento" arriba y el buscador debajo, con bordes alineados.
    <div className="rounded-[1.75rem] bg-white p-2 shadow-suave lg:p-3">
      {conExperiencias && (
        <div role="tablist" aria-label={t.queBuscar} className="mb-1 flex gap-1 rounded-full bg-arena p-1 sm:inline-flex">
          {pestana('negocios', t.negocios, Store)}
          {pestana('experiencias', t.experiencias, Compass)}
        </div>
      )}
      <div id="panel-negocios" role="tabpanel" aria-labelledby="tab-negocios" hidden={tab !== 'negocios'}>
        <form action="/negocios" role="search" aria-label={t.buscarNegocios} className="grid gap-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
          <label className={field}>
            <Search className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-xs text-pizarra">{t.queNecesitas}</span>
              <input name="q" maxLength={80} placeholder={t.ejemplo} className={control} />
            </span>
          </label>
          <label className={field}>
            <MapPin className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-xs text-pizarra">{t.municipio}</span>
              <select name="destination" defaultValue="" className={control}>
                <option value="">{t.todos}</option>
                {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
              </select>
            </span>
          </label>
          <label className={field}>
            <Store className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-xs text-pizarra">{t.tipo}</span>
              <select name="category" defaultValue="" className={control}>
                <option value="">{t.todos}</option>
                {businessCategories.map((c) => <option key={c.slug} value={c.slug}>{nombreCategoria(c, idioma)}</option>)}
              </select>
            </span>
          </label>
          <button type="submit" className="btn-primary h-full min-h-12 px-7 sm:col-span-2 lg:col-span-1">
            <Search className="h-4 w-4" aria-hidden /> {t.buscar}
          </button>
        </form>
      </div>
      {conExperiencias && (
        <div id="panel-experiencias" role="tabpanel" aria-labelledby="tab-experiencias" hidden={tab !== 'experiencias'}>
          <SearchBar destinations={destinations} categories={experienceCategories} embebido />
        </div>
      )}
    </div>
  );
}
