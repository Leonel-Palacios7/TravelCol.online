'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { Copy, Plus, Trash2 } from 'lucide-react';
import { DIAS, ORDEN_SEMANA, type WeeklyHours } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

const MAX_FRANJAS = 3;
const DIAS_HABILES = [1, 2, 3, 4, 5];
const es24 = (r: { open: string; close: string }) => r.open === '00:00' && r.close === '23:59';

/**
 * Editor del horario por día. Cada día puede estar cerrado, abierto 24 horas o tener hasta tres
 * franjas (por ejemplo 7:00–12:30 y 14:00–18:00). Un cierre anterior a la apertura termina al día
 * siguiente (bares y licoreras que cierran después de medianoche).
 */
export function EditorHorario({ value, onChange }: { value: WeeklyHours | null | undefined; onChange: (v: WeeklyHours | null) => void }) {
  const t = useT();
  const horas = value ?? [];
  const delDia = (d: number) => horas.filter((r) => r.day === d);
  const cambiarDia = (d: number, franjas: Array<{ open: string; close: string }>) => {
    const resto = horas.filter((r) => r.day !== d);
    const nuevo = [...resto, ...franjas.map((f) => ({ day: d, ...f }))].sort((a, b) => a.day - b.day || a.open.localeCompare(b.open));
    onChange(nuevo.length ? nuevo : null);
  };
  const copiar = (origen: number, destinos: number[]) => {
    const base = delDia(origen);
    const resto = horas.filter((r) => !destinos.includes(r.day) || r.day === origen);
    const copias = destinos.filter((d) => d !== origen).flatMap((d) => base.map((f) => ({ day: d, open: f.open, close: f.close })));
    const nuevo = [...resto, ...copias].sort((a, b) => a.day - b.day || a.open.localeCompare(b.open));
    onChange(nuevo.length ? nuevo : null);
  };

  return (
    <div className="space-y-2" role="group" aria-label={t('Horario por día')}>
      {ORDEN_SEMANA.map((d) => {
        const franjas = delDia(d);
        const abierto = franjas.length > 0;
        const todoElDia = franjas.length === 1 && es24(franjas[0]!);
        return (
          <div key={d} className={cn('rounded-xl p-3 ring-1 transition', abierto ? 'bg-white ring-selva-900/10' : 'bg-arena/60 ring-transparent')} data-testid={`dia-${d}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="w-24 font-semibold text-selva-900">{t(DIAS[d])}</span>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-naranja-600"
                  checked={abierto}
                  onChange={(e) => cambiarDia(d, e.target.checked ? [{ open: '08:00', close: '18:00' }] : [])}
                  aria-label={t('{p0}: abierto', { p0: t(DIAS[d]) })}
                />
                {abierto ? t('Abierto') : t('Cerrado')}
              </label>
              {abierto && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-naranja-600"
                    checked={todoElDia}
                    onChange={(e) => cambiarDia(d, e.target.checked ? [{ open: '00:00', close: '23:59' }] : [{ open: '08:00', close: '18:00' }])}
                  />
                  24 horas
                </label>
              )}
              {abierto && d === 1 && (
                <button type="button" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline" onClick={() => copiar(1, DIAS_HABILES)}>
                  <Copy className="h-3.5 w-3.5" aria-hidden />Copiar a martes–viernes
                </button>
              )}
              {abierto && d === 6 && (
                <button type="button" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline" onClick={() => copiar(6, [6, 0])}>
                  <Copy className="h-3.5 w-3.5" aria-hidden />Copiar al domingo
                </button>
              )}
            </div>
            {abierto && !todoElDia && (
              <div className="mt-2 space-y-2">
                {franjas.map((f, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                    <input
                      type="time"
                      className="input w-32 py-1.5"
                      value={f.open}
                      aria-label={t('{p0}: abre (franja {p1})', { p0: t(DIAS[d]), p1: i + 1 })}
                      onChange={(e) => cambiarDia(d, franjas.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)))}
                    />
                    <span className="text-pizarra">a</span>
                    <input
                      type="time"
                      className="input w-32 py-1.5"
                      value={f.close}
                      aria-label={t('{p0}: cierra (franja {p1})', { p0: t(DIAS[d]), p1: i + 1 })}
                      onChange={(e) => cambiarDia(d, franjas.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)))}
                    />
                    {f.close < f.open && <span className="text-xs text-pizarra">{t('(cierra al día siguiente)')}</span>}
                    {franjas.length > 1 && (
                      <button type="button" className="rounded-full p-1.5 text-pizarra hover:bg-coral-100 hover:text-coral-600" onClick={() => cambiarDia(d, franjas.filter((_, j) => j !== i))} aria-label={t('Quitar franja {p0} del {p1}', { p0: i + 1, p1: DIAS[d] })}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                ))}
                {franjas.length < MAX_FRANJAS && (
                  <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline" onClick={() => cambiarDia(d, [...franjas, { open: '14:00', close: '18:00' }])}>
                    <Plus className="h-3.5 w-3.5" aria-hidden />Agregar franja (p. ej. jornada partida)
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
