import Link from 'next/link';

import { getT } from '@/lib/i18n/server';
/** Contenido de "no encontrado", sin menú ni pie: cada layout decide si los pone. */
export async function NoEncontrado({ principal = true }: { principal?: boolean }) {
  const t = await getT();
  const Tag = principal ? 'main' : 'div';
  return (
    <Tag id={principal ? 'contenido' : undefined} className="container-tc flex flex-col items-center py-24 text-center">
      <p className="script text-6xl text-tierra-500">{t('¡Uy!')}</p>
      <h1 className="mt-2 text-3xl font-bold text-selva-900">{t('No encontramos esta página')}</h1>
      <p className="mt-2 max-w-md text-pizarra">{t('Puede que el enlace esté incompleto o que el negocio o la experiencia ya no estén disponibles.')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-ghost">{t('Ir al inicio')}</Link>
        <Link href="/negocios" className="btn-miel">{t('Ver comercios')}</Link>
      </div>
    </Tag>
  );
}
