import Link from 'next/link';
import { getSession } from '@/lib/session';
import { HeaderShell } from './HeaderShell';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { LogoutButton } from './LogoutButton';
import { getT } from '@/lib/i18n/server';
import { SelectorIdioma, SelectorTema } from '@/components/preferencias/Controles';

const NAV = [
  { href: '/destinos', label: 'Municipios' },
  { href: '/negocios', label: 'Comercios' },
  { href: '/experiencias', label: 'Experiencias' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/para-negocios', label: 'Publica tu negocio' },
  { href: '/contacto', label: 'Contacto' },
];

export function panelFor(role: string) {
  if (role === 'ADMIN' || role === 'SUPPORT') return { href: '/admin', label: 'Administración' };
  if (role === 'PROVIDER') return { href: '/proveedor', label: 'Panel proveedor' };
  return { href: '/cuenta', label: 'Mi cuenta' };
}

export async function Header({ overlay = false }: { overlay?: boolean }) {
  const [user, t] = await Promise.all([getSession(), getT()]);
  const p = user ? panelFor(user.role) : null;
  const panel = p ? { ...p, label: t(p.label) } : null;
  const nav = NAV.map((n) => ({ ...n, label: t(n.label) }));
  return (
    <HeaderShell overlay={overlay}>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        {t('Saltar al contenido')}
      </a>
      <div className="container-tc flex h-18 items-center justify-between gap-4 py-3">
        <Logo light={overlay} />
        <nav aria-label={t('Principal')} className="hidden items-center xl:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${overlay ? 'text-white/90 hover:bg-white/15 hover:text-white' : 'text-selva-900 hover:bg-naranja-50 hover:text-naranja-700'}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-2 whitespace-nowrap xl:flex">
          <SelectorIdioma light={overlay} compacto />
          <SelectorTema light={overlay} />
          {user && panel ? (
            <>
              <Link href={panel.href} className={overlay ? 'btn bg-white/15 text-white hover:bg-white/25' : 'btn-ghost'}>
                {user?.avatarUrl && (
                  <img src={user.avatarUrl} alt="" className="-ml-2 h-7 w-7 rounded-full object-cover ring-2 ring-naranja-500" />
                )}
                {panel.label}
              </Link>
              <LogoutButton light={overlay} />
            </>
          ) : (
            <>
              <Link href="/ingresar" className={`btn ${overlay ? 'text-white hover:bg-white/15' : 'text-selva-900 hover:bg-naranja-50'}`}>
                {t('Ingresar')}
              </Link>
              <Link href="/registro" className="btn-miel">
                {t('Crear cuenta')}
              </Link>
            </>
          )}
        </div>
        <MobileMenu nav={nav} panel={panel} loggedIn={!!user} light={overlay} />
      </div>
    </HeaderShell>
  );
}
