import { getTr } from '@/lib/i18n/server';
import Link from 'next/link';

/** Contenido de "no encontrado", sin menú ni pie: cada layout decide si los pone. */
export async function NoEncontrado({ principal = true }: { principal?: boolean }) {
  const tr = await getTr();
  const Tag = principal ? 'main' : 'div';
  return (
    <Tag id={principal ? 'contenido' : undefined} className="container-tc flex flex-col items-center py-24 text-center">
      <p className="script text-6xl text-tierra-500">{tr("¡Uy!", "Oops!")}</p>
      <h1 className="mt-2 text-3xl font-bold text-selva-900">{tr("No encontramos esta página", "We couldn’t find this page")}</h1>
      <p className="mt-2 max-w-md text-pizarra">{tr("Puede que el enlace esté incompleto o que el negocio o la experiencia ya no estén disponibles.", "The link may be incomplete, or the business or experience may no longer be available.")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-ghost">{tr("Ir al inicio", "Go to home")}</Link>
        <Link href="/negocios" className="btn-miel">{tr("Ver comercios", "See businesses")}</Link>
      </div>
    </Tag>
  );
}
