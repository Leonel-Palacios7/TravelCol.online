'use client';

import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Pestañas accesibles (Tareas, Ideas, Alertas) del asistente del panel. */
export function PestanasAsistente({ pestanas }: { pestanas: Array<{ clave: string; etiqueta: string; cuenta?: number; alerta?: boolean; contenido: ReactNode }> }) {
  const [activa, setActiva] = useState(0);
  const base = useId();
  return (
    <div className="mt-4">
      <div role="tablist" aria-label="Asistente" className="flex flex-wrap gap-1 rounded-3xl bg-crema p-1 ring-1 ring-selva-900/5">
        {pestanas.map((p, i) => (
          <button
            key={p.clave}
            type="button"
            role="tab"
            id={`${base}-t${i}`}
            aria-selected={activa === i}
            aria-controls={`${base}-p${i}`}
            tabIndex={activa === i ? 0 : -1}
            onClick={() => setActiva(i)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              const n = (activa + (e.key === 'ArrowRight' ? 1 : pestanas.length - 1)) % pestanas.length;
              setActiva(n);
              document.getElementById(`${base}-t${n}`)?.focus();
            }}
            className={cn('flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition',
              activa === i ? 'bg-white text-selva-900 shadow-sm' : 'text-pizarra hover:text-selva-900')}
          >
            {p.etiqueta}
            {!!p.cuenta && (
              <span className={cn('rounded-full px-1.5 text-[10px] tabular-nums', p.alerta ? 'bg-coral-100 text-coral-600' : 'bg-naranja-100 text-naranja-800')}>{p.cuenta}</span>
            )}
          </button>
        ))}
      </div>
      {pestanas.map((p, i) => (
        <div key={p.clave} role="tabpanel" id={`${base}-p${i}`} aria-labelledby={`${base}-t${i}`} hidden={activa !== i} className="mt-3">
          {p.contenido}
        </div>
      ))}
    </div>
  );
}
