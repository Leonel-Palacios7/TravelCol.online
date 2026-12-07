import Link from 'next/link';

/** Contenido del 404, compartido por la página global y la de la sección pública. */
export function NotFoundContent() {
  return (
    <div className="container-tc flex flex-col items-center py-24 text-center">
      <p className="script text-6xl text-tierra-500">¡Uy!</p>
      <h1 className="mt-2 text-3xl font-bold text-selva-900">No encontramos esta página</h1>
      <p className="mt-2 max-w-md text-pizarra">Puede que el enlace esté incompleto, o que el negocio o la experiencia ya no esté disponible.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-ghost">Ir al inicio</Link>
        <Link href="/negocios" className="btn-primary">Ver negocios</Link>
        <Link href="/destinos" className="btn-miel">Ver municipios</Link>
      </div>
    </div>
  );
}
