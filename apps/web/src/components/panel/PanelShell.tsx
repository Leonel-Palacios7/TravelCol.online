import type { ReactNode } from 'react';
import { getT } from '@/lib/i18n/server';
import { initials } from '@/components/dashboard/format';
import { NavLink, type IconName } from './NavLink';
import { ModulosBar } from './ModulosBar';

export interface PanelNavItem {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
  badge?: 'mensajes';
  /** Módulo al que pertenece la sección (Inicio, Pagos, Operación…). */
  group?: string;
}

/**
 * Estructura común de los paneles: menú lateral agrupado por módulos, con la persona arriba,
 * y una barra superior con migas y los módulos como pestañas. En móvil el menú lateral se oculta
 * y la barra superior muestra las secciones del módulo abierto.
 */
export async function PanelShell({ title, subtitle, nav, children, avatarUrl }: { title: string; subtitle?: string; nav: PanelNavItem[]; children: ReactNode; avatarUrl?: string | null }) {
  const t = await getT();
  const items = nav.map((n) => ({ ...n, group: n.group ?? 'Inicio' }));
  const grupos = [...new Set(items.map((i) => i.group))];
  return (
    <div className="bg-arena/60">
      <div className="container-tc grid gap-6 py-6 lg:grid-cols-[250px_1fr] lg:gap-8 lg:py-8">
        <aside className="hidden min-w-0 lg:block">
          <div className="sticky top-24 rounded-xl2 bg-white p-4 shadow-tarjeta ring-1 ring-selva-900/5">
            <div className="flex items-center gap-3 rounded-xl bg-selva-950 p-3 text-white">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-naranja-500" />
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-naranja-500 text-sm font-bold text-tinta" aria-hidden>{initials(title) || '·'}</span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{title}</p>
                <p className="truncate text-xs text-white/70">{subtitle && t(subtitle)}</p>
              </div>
            </div>
            <nav aria-label={title} className="mt-4 space-y-4">
              {grupos.map((g) => (
                <div key={g}>
                  <p className="px-3 pb-1 text-[11px] font-bold tracking-wider text-pizarra uppercase">{t(g)}</p>
                  <div className="flex flex-col gap-0.5">
                    {items.filter((i) => i.group === g).map((n) => <NavLink key={n.href} {...n} />)}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </aside>
        <div className="min-w-0">
          <ModulosBar panel={subtitle ?? title} nav={items} />
          {children}
        </div>
      </div>
    </div>
  );
}

export function PanelTitle({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-selva-900 sm:text-3xl">{title}</h1>
        {children && <div className="mt-1 max-w-2xl text-sm text-pizarra">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = 'selva' }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'selva' | 'sol' | 'tierra' | 'neutral' }) {
  const tones = {
    selva: 'border-l-selva-600',
    sol: 'border-l-miel-500',
    tierra: 'border-l-tierra-500',
    neutral: 'border-l-pizarra/40',
  };
  return (
    <div className={`card border-l-4 p-5 ${tones[tone]}`}>
      <p className="text-xs font-semibold tracking-wide text-pizarra uppercase">{label}</p>
      <p className="mt-1 text-2xl font-bold text-selva-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-pizarra">{hint}</p>}
    </div>
  );
}

export function TableCard({ children }: { children: ReactNode }) {
  return (
    <div className="card overflow-x-auto p-2 sm:p-4">
      <table className="table-tc">{children}</table>
    </div>
  );
}

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-selva-900">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
