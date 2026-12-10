import { Avatar } from '@/components/ui/Avatar';
import type { ReactNode } from 'react';
import { NavLink, type IconName } from './NavLink';
import { ModuloTabs } from './ModuloTabs';

export interface PanelNavItem {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
  badge?: 'mensajes';
  /** Módulo al que pertenece (Pagos, Directorio…): agrupa el menú y muestra pestañas arriba. */
  group?: string;
}

/** Estructura común de los paneles: navegación lateral (horizontal en móvil) y contenido. */
export function PanelShell({ title, subtitle, nav, children, avatarUrl }: { title: string; subtitle?: string; nav: PanelNavItem[]; children: ReactNode; avatarUrl?: string | null }) {
  return (
    <div className="container-tc grid gap-6 py-6 lg:grid-cols-[240px_1fr] lg:gap-10 lg:py-10">
      <aside className="min-w-0">
        <div className="mb-4 hidden items-center gap-3 lg:flex">
          <Avatar nombre={title} url={avatarUrl} size={48} className="ring-2 ring-white shadow-sm" />
          <div className="min-w-0">
            <p className="script text-2xl leading-none text-tierra-500">{subtitle}</p>
            <p className="truncate text-lg font-bold text-selva-900">{title}</p>
          </div>
        </div>
        <nav aria-label={title} className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {nav.map((n, i) => (
            <div key={n.href} className="contents">
              {n.group && n.group !== nav[i - 1]?.group && (
                <p className="mt-4 mb-1 hidden px-3.5 text-[11px] font-semibold tracking-[0.14em] text-pizarra uppercase first:mt-0 lg:block">{n.group}</p>
              )}
              <NavLink href={n.href} label={n.label} icon={n.icon} exact={n.exact} badge={n.badge} />
            </div>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <ModuloTabs nav={nav} />
        {children}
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
