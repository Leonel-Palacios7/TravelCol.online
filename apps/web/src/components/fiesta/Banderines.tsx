import { getTr } from '@/lib/i18n/server';
const COLORES = ['#f28c38', '#ffd36b', '#8c86d9', '#3a7a72', '#ff9d8f'];

/** Guirnalda de banderines para "vestir de fiesta" el mapa u otro bloque en fechas especiales. */
export async function Banderines({ titulo, prefijo }: { titulo: string; prefijo?: string }) {
  const tr = await getTr();
  prefijo ??= tr("De fiesta", "Festival time");
  const n = 24;
  return (
    <div className="pointer-events-none absolute inset-0 z-[500]" data-testid="banderines-fiesta">
      <svg viewBox={`0 0 ${n * 40} 40`} preserveAspectRatio="none" className="absolute inset-x-0 -top-7 h-7 w-full sm:-top-8 sm:h-8" aria-hidden>
        <path d={`M0 4 Q ${n * 20} 22 ${n * 40} 4`} stroke="#66574d" strokeWidth="1.5" fill="none" />
        {Array.from({ length: n }, (_, i) => {
          const x = i * 40 + 6;
          const t = (x + 14) / (n * 40);
          const y = 4 + 18 * 4 * t * (1 - t) * 0.5;
          return <path key={i} d={`M${x} ${y} L${x + 28} ${y} L${x + 14} ${y + 18} Z`} fill={COLORES[i % COLORES.length]} />;
        })}
      </svg>
      <p className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-selva-900 shadow-sm">{prefijo}: {titulo}</p>
    </div>
  );
}
