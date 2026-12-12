import Link from 'next/link';
import { getSession } from '@/lib/session';
import { Avatar } from '@/components/ui/Avatar';
import { HeaderShell } from './HeaderShell';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { LogoutButton } from './LogoutButton';
import { ThemeToggle } from './ThemeToggle';
import { SelectorIdioma } from './SelectorIdioma';
import { getT } from '@/lib/i18n/server';
import type { Diccionario } from '@/lib/i18n/diccionario';
import { moduloActivo } from '@/lib/modulos';

const NAV_TODO: Array<{ href: string; clave: keyof Diccionario['nav']; modulo?: 'experiencias' }> = [
  { href: '/destinos', clave: 'municipios' },
  { href: '/negocios', clave: 'comercios' },
  { href: '/negocios-en-linea', clave: 'enLinea' },
  { href: '/experiencias', clave: 'experiencias', modulo: 'experiencias' as const },
  { href: '/eventos', clave: 'eventos' },
  { href: '/para-negocios', clave: 'publica' },
  { href: '/contacto', clave: 'contacto' },
];

export function panelFor(role: string, nav?: Diccionario['nav']) {
  if (role === 'ADMIN' || role === 'SUPPORT') return { href: '/admin', label: nav?.administracion ?? 'Administración' };
  if (role === 'PROVIDER') return { href: '/proveedor', label: nav?.panelProveedor ?? 'Panel proveedor' };
  return { href: '/cuenta', label: nav?.miCuenta ?? 'Mi cuenta' };
}

export async function Header({ overlay = false }: { overlay?: boolean }) {
  const [user, t] = await Promise.all([getSession(), getT()]);
  const panel = user ? panelFor(user.role, t.nav) : null;
  const NAV = NAV_TODO.filter((n) => !n.modulo || moduloActivo(n.modulo)).map(({ href, clave }) => ({ href, label: t.nav[clave] }));
  return (
    <HeaderShell overlay={overlay}>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        {t.nav.saltar}
      </a>
      <div className="container-tc flex min-h-16 items-center justify-between gap-3 py-2 sm:min-h-18 sm:gap-5 sm:py-3 xl:gap-4 2xl:gap-6">
        <Logo light={overlay} />
        <nav aria-label={t.nav.principal} className="hidden flex-1 items-center justify-center gap-0.5 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-full px-2 py-2 text-sm font-medium whitespace-nowrap 2xl:px-3 transition-colors ${overlay ? 'text-white/90 hover:bg-white/15 hover:text-white' : 'text-selva-900 hover:bg-naranja-50 hover:text-naranja-700'}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-1 whitespace-nowrap xl:flex">
          <SelectorIdioma light={overlay} />
          <ThemeToggle light={overlay} />
          {user && panel ? (
            <>
              <Link href={panel.href} className={`${overlay ? 'btn bg-white/15 text-white hover:bg-white/25' : 'btn-ghost'} pl-1.5`}>
                <Avatar nombre={user.fullName} url={user.avatarUrl} size={28} />
                {panel.label}
              </Link>
              <LogoutButton light={overlay} />
            </>
          ) : (
            <>
              <Link href="/ingresar" className={`btn ${overlay ? 'text-white hover:bg-white/15' : 'text-selva-900 hover:bg-naranja-50'}`}>
                {t.nav.ingresar}
              </Link>
              <Link href="/registro" className="btn-miel">
                {t.nav.crearCuenta}
              </Link>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1 xl:hidden">
          {/* En pantallas muy angostas el idioma y el tema van dentro del menú, para no apretar el logo. */}
          <div className="hidden items-center gap-0.5 sm:flex">
            <SelectorIdioma light={overlay} />
            <ThemeToggle light={overlay} />
          </div>
          <MobileMenu nav={NAV} panel={panel} loggedIn={!!user} light={overlay} />
        </div>
      </div>
    </HeaderShell>
  );
}
