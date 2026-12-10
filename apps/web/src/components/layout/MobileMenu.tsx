'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useT } from '@/components/preferencias/Preferencias';
import { SelectorIdioma, SelectorTema } from '@/components/preferencias/Controles';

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
  const t = useT();
  return (
    <div className="flex items-center gap-1 xl:hidden">
      <SelectorTema light={light} />
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="menu-movil"
        className={`rounded-full p-2 ${light ? 'text-white hover:bg-white/10' : 'text-selva-900 hover:bg-selva-50'}`}
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
        <span className="sr-only">{open ? t('Cerrar menú') : t('Abrir menú')}</span>
      </button>
      {open && (
        <div id="menu-movil" className="entrada absolute inset-x-3 top-18 z-40 rounded-2xl bg-white p-4 shadow-suave ring-1 ring-naranja-100">
          <nav aria-label={t('Menú móvil')} className="flex flex-col">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-medium text-selva-900 hover:bg-naranja-50 hover:text-naranja-700">
                {n.label}
              </Link>
            ))}
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-selva-900/10 pt-3 text-sm font-medium text-selva-900">
              {t('Idioma')}
              <SelectorIdioma />
            </div>
            <div className="mt-3 flex gap-2 border-t border-selva-900/10 pt-3">
              {loggedIn && panel ? (
                <Link href={panel.href} onClick={() => setOpen(false)} className="btn-primary flex-1">
                  {panel.label}
                </Link>
              ) : (
                <>
                  <Link href="/ingresar" onClick={() => setOpen(false)} className="btn-ghost flex-1">
                    {t('Ingresar')}
                  </Link>
                  <Link href="/registro" onClick={() => setOpen(false)} className="btn-miel flex-1">
                    {t('Crear cuenta')}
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
