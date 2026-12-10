'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { useT } from '@/components/preferencias/Preferencias';
import { cn } from '@/lib/cn';
import { NavLink, type IconName } from './NavLink';

interface Item { href: string; label: string; icon: IconName; exact?: boolean; badge?: 'mensajes'; group: string }

const activo = (path: string, i: Pick<Item, 'href' | 'exact'>) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`));

/**
 * Barra superior del panel: migas (panel › módulo › sección) y los módulos como pestañas.
 * En móvil, además, muestra las secciones del módulo abierto (el menú lateral se oculta).
 */
export function ModulosBar({ panel, nav }: { panel: string; nav: Item[] }) {
  const t = useT();
  const path = usePathname();
  // La sección activa es la de ruta más larga que coincide (p. ej. /admin/negocios/verificacion).
  const actual = nav.filter((i) => activo(path, i)).sort((a, b) => b.href.length - a.href.length)[0];
  const grupos = [...new Set(nav.map((i) => i.group))];
  const grupo = actual?.group ?? grupos[0];
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t('Ruta')} className="flex items-center gap-1 text-xs text-pizarra">
          <span>{t(panel)}</span>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <span>{t(grupo ?? '')}</span>
          {actual && actual.label !== grupo && (
            <>
              <ChevronRight className="h-3 w-3" aria-hidden />
              <span className="font-semibold text-selva-900">{t(actual.label)}</span>
            </>
          )}
        </nav>
        <nav aria-label={t('Módulos')} className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 sm:mx-0 sm:w-auto sm:rounded-full sm:bg-white sm:p-1 sm:shadow-sm sm:ring-1 sm:ring-selva-900/10">
          {grupos.map((g) => {
            const primero = nav.find((i) => i.group === g)!;
            const on = g === grupo;
            return (
              <Link key={g} href={primero.href} aria-current={on ? 'true' : undefined}
                className={cn('shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors', on ? 'bg-selva-900 text-white' : 'text-selva-900 hover:bg-selva-50')}>
                {t(g)}
              </Link>
            );
          })}
        </nav>
      </div>
      <nav aria-label={t(grupo ?? '')} className="-mx-4 mt-3 flex gap-1 overflow-x-auto px-4 pb-1 lg:hidden">
        {nav.filter((i) => i.group === grupo).map((i) => <NavLink key={i.href} {...i} />)}
      </nav>
    </div>
  );
}
