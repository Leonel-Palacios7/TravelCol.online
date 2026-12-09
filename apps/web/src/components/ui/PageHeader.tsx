import type { ReactNode } from 'react';
import { TornEdge } from './TornEdge';
import { EscenaTurismo } from './EscenaTurismo';

/** Encabezado de página en durazno pastel con una escena de turismo (globo, parapente, palmeras) y borde rasgado. */
export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-naranja-100 via-naranja-50 to-miel-100 pt-12 pb-16 text-tinta">
      <span aria-hidden className="animate-flotar absolute -top-16 -right-10 h-56 w-56 rounded-full bg-anil-100 blur-2xl" />
      <span aria-hidden className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-selva-100 blur-2xl" />
      <EscenaTurismo className="pointer-events-none absolute right-0 bottom-2 hidden h-52 w-[26rem] opacity-70 sm:block lg:right-8" />
      <div className="entrada container-tc relative">
        {eyebrow && <p className="script text-3xl text-naranja-700">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-bold text-selva-900 sm:text-4xl lg:text-5xl">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-pizarra">{children}</div>}
      </div>
      <TornEdge position="bottom" color="#fffaf5" />
    </section>
  );
}
