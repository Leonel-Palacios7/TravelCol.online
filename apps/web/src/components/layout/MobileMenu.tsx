'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useT } from '@/lib/i18n/cliente';
import { SelectorIdioma } from './SelectorIdioma';
import { ThemeToggle } from './ThemeToggle';

export function MobileMenu({
  nav,
  panel,
  loggedIn,
  light,
}: {
  nav: Array<{ href: string; label: string }>;
  panel: { href: string; label: string } | null;
  loggedIn: boolean;
  light: boolean;
}) {
  const [open, setOpen] = useState(false);
  const t = useT().nav;
  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="menu-movil"
        className={`rounded-full p-2 ${light ? 'text-white hover:bg-white/10' : 'text-selva-900 hover:bg-selva-50'}`}
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
        <span className="sr-only">{open ? t.cerrarMenu : t.abrirMenu}</span>
      </button>
      {open && (
        <div id="menu-movil" className="entrada absolute inset-x-3 top-full z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl bg-white p-4 shadow-suave ring-1 ring-naranja-100">
          <nav aria-label={t.menuMovil} className="flex flex-col">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-medium text-selva-900 hover:bg-naranja-50 hover:text-naranja-700">
                {n.label}
              </Link>
            ))}
            <div className="mt-3 flex items-center gap-1 border-t border-selva-900/10 pt-3 sm:hidden">
              <SelectorIdioma />
              <ThemeToggle conTexto />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-selva-900/10 pt-3">
              {loggedIn && panel ? (
                <Link href={panel.href} onClick={() => setOpen(false)} className="btn-primary flex-1">
                  {panel.label}
                </Link>
              ) : (
                <>
                  <Link href="/ingresar" onClick={() => setOpen(false)} className="btn-ghost flex-1">
                    {t.ingresar}
                  </Link>
                  <Link href="/registro" onClick={() => setOpen(false)} className="btn-miel flex-1">
                    {t.crearCuenta}
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
