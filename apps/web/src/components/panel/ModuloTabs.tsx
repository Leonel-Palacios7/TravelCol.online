'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { PanelNavItem } from './PanelShell';
import { cn } from '@/lib/cn';

const activo = (path: string, n: PanelNavItem) => (n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`));

/**
 * Pestañas del módulo actual (como "Overview · Wallets · Cards"): muestra las secciones del mismo
 * módulo arriba del contenido para moverse dentro de él sin volver al menú.
 */
export function ModuloTabs({ nav }: { nav: PanelNavItem[] }) {
  const path = usePathname();
  // La sección más específica que coincide con la ruta.
  const actual = nav.filter((n) => activo(path, n)).sort((a, b) => b.href.length - a.href.length)[0];
  if (!actual?.group) return null;
  const hermanos = nav.filter((n) => n.group === actual.group);
  if (hermanos.length < 2) return null;
  return (
    <nav aria-label={actual.group} className="-mx-1 mb-6 overflow-x-auto px-1" data-testid="modulo-tabs">
      <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-pizarra uppercase">{actual.group}</p>
      <ul className="inline-flex gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-selva-900/10">
        {hermanos.map((n) => {
          const on = n.href === actual.href;
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={on ? 'page' : undefined}
                className={cn('block rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors', on ? 'bg-selva-900 text-white' : 'text-selva-900 hover:bg-selva-50')}
              >
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
