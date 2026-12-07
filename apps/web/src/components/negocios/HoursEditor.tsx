'use client';

import { Copy, Plus, Sun, X } from 'lucide-react';
import { DIAS_SEMANA, type BusinessHour } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

type Tramo = { abre: string; cierra: string };
const POR_DEFECTO: Tramo = { abre: '08:00', cierra: '18:00' };

/**
 * Editor del horario semanal: por cada día, cerrado o uno/dos tramos (para negocios que cierran
 * al mediodía). Atajos: copiar el lunes a los días hábiles y "abierto 24 horas".
 */
export function HoursEditor({ value, onChange }: { value: BusinessHour[] | null | undefined; onChange: (v: BusinessHour[] | null) => void }) {
  const tramos = value ?? [];
  const delDia = (d: number): Tramo[] => tramos.filter((t) => t.d === d).map(({ abre, cierra }) => ({ abre, cierra }));
  const fijarDia = (d: number, nuevos: Tramo[]) => {
    const resto = tramos.filter((t) => t.d !== d);
    const todo = [...resto, ...nuevos.map((t) => ({ d, ...t }))].sort((a, b) => a.d - b.d || a.abre.localeCompare(b.abre));
    onChange(todo.length ? todo : null);
  };
  const copiarLunes = () => {
    const lunes = delDia(0);
    const otros = tramos.filter((t) => t.d > 4);
    onChange([...[0, 1, 2, 3, 4].flatMap((d) => lunes.map((t) => ({ d, ...t }))), ...otros]);
  };
  const veinticuatro = () => onChange([0, 1, 2, 3, 4, 5, 6].map((d) => ({ d, abre: '00:00', cierra: '24:00' })));

  return (
    <fieldset className="rounded-2xl border border-selva-900/10 p-4">
      <legend className="px-1 text-sm font-semibold text-selva-900">Horario de atención</legend>
      <p className="text-xs text-pizarra">Los viajeros verán si estás <strong>abierto ahora</strong>. Hora de Colombia; usa 24:00 para medianoche.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="chip" onClick={copiarLunes} disabled={delDia(0).length === 0}>
          <Copy className="h-4 w-4" aria-hidden />Copiar lunes a viernes
        </button>
        <button type="button" className="chip" onClick={veinticuatro}>
          <Sun className="h-4 w-4" aria-hidden />Abierto 24 horas
        </button>
        {tramos.length > 0 && (
          <button type="button" className="chip" onClick={() => onChange(null)}>
            <X className="h-4 w-4" aria-hidden />Borrar horario
          </button>
        )}
      </div>
      <ul className="mt-4 divide-y divide-selva-900/5">
        {DIAS_SEMANA.map((dia, d) => {
          const t = delDia(d);
          const abierto = t.length > 0;
          return (
            <li key={dia} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
              <label className="flex w-36 shrink-0 items-center gap-2 text-sm font-medium">
                <input type="checkbox" className="h-4 w-4 accent-naranja-600" checked={abierto} onChange={(e) => fijarDia(d, e.target.checked ? [POR_DEFECTO] : [])} />
                {dia}
              </label>
              {abierto ? (
                <div className="flex flex-wrap items-center gap-2">
                  {t.map((tr, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 rounded-xl bg-naranja-50 px-2 py-1">
                      <input type="time" aria-label={`${dia}: abre`} className="input h-9 w-[7.5rem] px-2 py-1" value={tr.abre} step={900}
                        onChange={(e) => fijarDia(d, t.map((x, j) => (j === i ? { ...x, abre: e.target.value } : x)))} />
                      <span aria-hidden>–</span>
                      <input type="time" aria-label={`${dia}: cierra`} className="input h-9 w-[7.5rem] px-2 py-1" value={tr.cierra === '24:00' ? '23:59' : tr.cierra} step={900}
                        onChange={(e) => fijarDia(d, t.map((x, j) => (j === i ? { ...x, cierra: e.target.value === '23:59' ? '24:00' : e.target.value } : x)))} />
                      {t.length > 1 && (
                        <button type="button" className="rounded-full p-1 hover:bg-white" aria-label={`Quitar horario ${i + 1} del ${dia}`} onClick={() => fijarDia(d, t.filter((_, j) => j !== i))}>
                          <X className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      )}
                    </span>
                  ))}
                  {t.length < 2 && (
                    <button type="button" className={cn('inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline')}
                      onClick={() => fijarDia(d, [...t, { abre: '14:00', cierra: '18:00' }])}>
                      <Plus className="h-3.5 w-3.5" aria-hidden />Cierra al mediodía
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-sm text-coral-600">Cerrado</span>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
