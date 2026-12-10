import type { ReactNode } from 'react';
import Link from 'next/link';
import { getTr } from '@/lib/i18n/server';
import { Header } from '@/components/layout/Header';
import { GuardiaSesion } from './GuardiaSesion';
import { AvisoLegal } from './AvisoLegal';

/** Marco de las áreas privadas: cabecera del sitio y pie compacto. */
export async function PanelFrame({ children }: { children: ReactNode }) {
  const tr = await getTr();
  return (
    <>
      <GuardiaSesion />
      <Header />
      <AvisoLegal />
      <main id="contenido" tabIndex={-1} className="min-h-[70vh] outline-none">{children}</main>
      <footer className="border-t border-selva-900/10 py-6 text-center text-xs text-pizarra">
        <div className="franja-atardecer mx-auto mb-3 h-1 w-24 rounded-full" />
        TravelCol.online · <Link href="/legal/terminos" className="hover:underline">{tr("Términos", "Terms")}</Link> · <Link href="/legal/privacidad" className="hover:underline">{tr("Privacidad", "Privacy")}</Link> · <Link href="/contacto" className="hover:underline">{tr("PQR y ayuda", "Requests and help")}</Link>
      </footer>
    </>
  );
}
