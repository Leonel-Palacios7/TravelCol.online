import Link from 'next/link';

import { getT } from '@/lib/i18n/server';
/** Paginación basada en la URL (?page=N); conserva el resto de filtros. */
export async function Pager({ page, pageSize, total, basePath, params = {} }: { page: number; pageSize: number; total: number; basePath: string; params?: Record<string, string | undefined> }) {
  const t = await getT();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    q.set('page', String(p));
    return `${basePath}?${q.toString()}`;
  };
  return (
    <nav aria-label={t('Paginación')} className="mt-4 flex items-center justify-between text-sm">
      <span className="text-pizarra">{t('Página {page} de {pages} · {total} registros', { page, pages, total })}</span>
      <div className="flex gap-2">
        {page > 1 && <Link className="btn-ghost px-4 py-1.5" href={href(page - 1)}>{t('Anterior')}</Link>}
        {page < pages && <Link className="btn-ghost px-4 py-1.5" href={href(page + 1)}>{t('Siguiente')}</Link>}
      </div>
    </nav>
  );
}

/** Filtro de estado como pestañas (enlaces). */
export async function StatusTabs({ basePath, current, options, param = 'status' }: { basePath: string; current?: string; options: Array<{ value?: string; label: string }>; param?: string }) {
  const t = await getT();
  return (
    <div className="mb-4 flex flex-wrap gap-2" role="tablist">
      {options.map((o) => {
        const active = (o.value ?? '') === (current ?? '');
        return (
          <Link
            key={o.label}
            role="tab"
            aria-selected={active}
            href={o.value ? `${basePath}?${param}=${o.value}` : basePath}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${active ? 'bg-naranja-500 text-tinta' : 'bg-white text-selva-900 shadow-tarjeta hover:bg-selva-50'}`}
          >
            {t(o.label)}
          </Link>
        );
      })}
    </div>
  );
}
