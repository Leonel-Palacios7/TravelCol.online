'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useTr } from '@/lib/i18n/cliente';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const tr = useTr();
  useEffect(() => {
    // Solo el identificador; el detalle queda en los registros del servidor.
    console.error('Error de interfaz', error.digest);
  }, [error]);
  return (
    <main id="contenido" className="container-tc flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="script text-5xl text-tierra-500">{tr('Algo salió mal', 'Something went wrong')}</p>
      <h1 className="mt-2 text-2xl font-bold text-selva-900">{tr('No pudimos cargar esta sección', 'We could not load this section')}</h1>
      <p className="mt-2 max-w-md text-pizarra">{tr('Inténtalo de nuevo en unos segundos. Si el problema continúa, escríbenos desde Contacto', 'Try again in a few seconds. If the problem continues, write to us from Contact')}{error.digest ? tr(` indicando el código ${error.digest}`, ` and include the code ${error.digest}`) : ''}.</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className="btn-primary">{tr('Reintentar', 'Try again')}</button>
        <Link href="/" className="btn-ghost">{tr('Ir al inicio', 'Go home')}</Link>
      </div>
    </main>
  );
}
