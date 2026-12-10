import type { ReactNode } from 'react';
import { MapPin } from 'lucide-react';
import { FOTOS } from '@/lib/fotos';
import { Foto } from './Foto';
import { TornEdge } from './TornEdge';

/**
 * Encabezado de página: fondo durazno institucional y, en pantallas grandes, un mosaico sobrio
 * de fotos de la región (cascadas, café y pueblo) con la ubicación. Sin animaciones decorativas.
 */
export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-naranja-100 via-naranja-50 to-miel-100 pt-12 pb-16 text-tinta">
      <span aria-hidden className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-anil-100/70 blur-2xl" />
      <span aria-hidden className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-selva-100/70 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute top-1/2 right-[max(2rem,calc((100vw-80rem)/2+2rem))] hidden -translate-y-[56%] lg:block">
        <div className="grid grid-cols-[9.5rem_8rem] grid-rows-2 gap-2.5">
          <div className="relative row-span-2 h-48 overflow-hidden rounded-2xl shadow-tarjeta ring-1 ring-white/70">
            <Foto foto={FOTOS.cascada} alt="" sizes="152px" />
          </div>
          <div className="relative overflow-hidden rounded-2xl shadow-tarjeta ring-1 ring-white/70"><Foto foto={FOTOS.cafe} alt="" sizes="128px" /></div>
          <div className="relative overflow-hidden rounded-2xl shadow-tarjeta ring-1 ring-white/70"><Foto foto={FOTOS.pueblo} alt="" sizes="128px" /></div>
        </div>
        <p className="absolute -bottom-4 -left-6 flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-selva-900 shadow-tarjeta ring-1 ring-selva-900/5">
          <MapPin className="h-3.5 w-3.5 text-naranja-600" />
          Villeta · Sasaima · La Vega
        </p>
      </div>
      <div className="entrada container-tc relative lg:pr-80">
        {eyebrow && <p className="script text-3xl text-naranja-700">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-bold text-selva-900 sm:text-4xl lg:text-5xl">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-pizarra">{children}</div>}
      </div>
      <TornEdge position="bottom" color="#fffaf5" />
    </section>
  );
}
