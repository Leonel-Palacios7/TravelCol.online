import type { ReactNode } from 'react';
import { Bike, Camera, Coffee, Compass, Luggage, Sun, Tent, TreePalm, type LucideIcon } from 'lucide-react';
import { TornEdge } from './TornEdge';

/**
 * Viñetas de viaje que flotan a la derecha del encabezado: sol, palma, café, cámara, brújula,
 * carpa, bici y maleta (lo que se vive en Villeta, Sasaima y La Vega). Solo decoración.
 */
const VINETAS: Array<{ Icon: LucideIcon; color: string; giro: string }> = [
  { Icon: Sun, color: 'bg-miel-100 text-naranja-600', giro: 'rotate-6' },
  { Icon: TreePalm, color: 'bg-selva-100 text-selva-700', giro: '-rotate-3' },
  { Icon: Camera, color: 'bg-anil-100 text-selva-800', giro: 'rotate-3' },
  { Icon: Coffee, color: 'bg-naranja-100 text-naranja-700', giro: '-rotate-6' },
  { Icon: Compass, color: 'bg-white text-naranja-600', giro: '-rotate-3' },
  { Icon: Tent, color: 'bg-selva-50 text-selva-700', giro: 'rotate-6' },
  { Icon: Bike, color: 'bg-miel-100 text-naranja-700', giro: '-rotate-6' },
  { Icon: Luggage, color: 'bg-naranja-50 text-selva-800', giro: 'rotate-3' },
];

/** Encabezado de página en durazno pastel con viñetas de viaje y borde rasgado. */
export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-naranja-100 via-naranja-50 to-miel-100 pt-12 pb-16 text-tinta">
      <span aria-hidden className="animate-flotar absolute -top-16 -right-10 h-56 w-56 rounded-full bg-anil-100 blur-2xl" />
      <span aria-hidden className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-selva-100 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute top-1/2 right-[max(2rem,calc((100vw-80rem)/2+2rem))] hidden -translate-y-[58%] grid-cols-4 gap-3 lg:grid">
        {VINETAS.map(({ Icon, color, giro }, i) => (
          <span
            key={i}
            className={`animate-flotar grid h-14 w-14 place-items-center rounded-2xl p-3 shadow-sm ring-1 ring-white/80 ${color} ${giro} ${i % 2 ? 'translate-y-5' : ''}`}
            style={{ animationDelay: `${-i * 0.7}s` }}
          >
            <Icon className="h-full w-full" strokeWidth={1.75} />
          </span>
        ))}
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
