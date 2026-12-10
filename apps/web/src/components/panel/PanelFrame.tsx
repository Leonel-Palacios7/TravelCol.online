import type { ReactNode } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { GuardiaSesion } from './GuardiaSesion';
import { AceptarTerminos } from './AceptarTerminos';

import { getT } from '@/lib/i18n/server';
/** Marco de las áreas privadas: cabecera del sitio y pie compacto. */
export async function PanelFrame({ children }: { children: ReactNode }) {
  const t = await getT();
  return (
    <>
      <GuardiaSesion />
      <AceptarTerminos />
      <Header />
      <main id="contenido" tabIndex={-1} className="min-h-[70vh] outline-none">{children}</main>
      <footer className="border-t border-selva-900/10 py-6 text-center text-xs text-pizarra">
        <div className="franja-atardecer mx-auto mb-3 h-1 w-24 rounded-full" />
        TravelCol.online · <Link href="/legal/terminos" className="hover:underline">{t('Términos')}</Link> · <Link href="/legal/privacidad" className="hover:underline">{t('Privacidad')}</Link> · <Link href="/contacto" className="hover:underline">{t('PQR y ayuda')}</Link>
      </footer>
    </>
  );
}
