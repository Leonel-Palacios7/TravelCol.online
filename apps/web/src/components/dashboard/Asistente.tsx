'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, CheckCircle2, Lightbulb, ListChecks, Sparkles } from 'lucide-react';
import { useT } from '@/components/preferencias/Preferencias';
import { cn } from '@/lib/cn';

export interface AvisoItem {
  /** Texto ya traducido o clave de traducción (se pasa por t()). */
  texto: string;
  vars?: Record<string, string | number>;
  href?: string;
  /** Número a resaltar (pendientes, días…). */
  n?: number;
  tono?: 'bien' | 'aviso' | 'alerta';
}

const TABS = [
  { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  { id: 'tareas', label: 'Tareas', icon: ListChecks },
  { id: 'alertas', label: 'Alertas', icon: AlertTriangle },
] as const;
type Tab = (typeof TABS)[number]['id'];

/**
 * Panel asistente del tablero: ideas, tareas y alertas calculadas con los datos del rol.
 * Se muestra a la derecha en pantallas muy anchas y arriba del tablero en las demás.
 */
export function Asistente({ ideas, tareas, alertas }: { ideas: AvisoItem[]; tareas: AvisoItem[]; alertas: AvisoItem[] }) {
  const t = useT();
  const listas: Record<Tab, AvisoItem[]> = { ideas, tareas, alertas };
  const [tab, setTab] = useState<Tab>(alertas.length ? 'alertas' : tareas.length ? 'tareas' : 'ideas');
  const items = listas[tab];
  return (
    <aside className="rounded-xl2 bg-white p-4 shadow-tarjeta ring-1 ring-selva-900/5" aria-labelledby="asistente-titulo">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-naranja-500 to-miel-500 text-tinta"><Sparkles className="h-4 w-4" aria-hidden /></span>
        <div>
          <h2 id="asistente-titulo" className="text-sm font-bold text-selva-900">{t('Asistente del panel')}</h2>
          <p className="text-[11px] text-pizarra">{t('Lo que conviene revisar hoy')}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-arena p-1" role="tablist">
        {TABS.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)}
            className={cn('flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors', tab === x.id ? 'bg-white text-selva-900 shadow-sm' : 'text-pizarra hover:text-selva-900')}>
            <x.icon className="h-3.5 w-3.5" aria-hidden />{t(x.label)}
            {listas[x.id].length > 0 && <span className={cn('rounded-full px-1.5 text-[10px] leading-4', x.id === 'alertas' ? 'bg-coral-600 text-white' : 'bg-selva-900/10 text-selva-900')}>{listas[x.id].length}</span>}
          </button>
        ))}
      </div>
      <ul className="mt-3 space-y-2" role="tabpanel">
        {items.length ? items.map((it, i) => {
          const body = (
            <>
              <span className={cn('mt-0.5 grid h-7 min-w-7 shrink-0 place-items-center rounded-lg px-1 text-xs font-bold tabular-nums',
                it.tono === 'alerta' ? 'bg-coral-100 text-coral-600' : it.tono === 'aviso' ? 'bg-miel-100 text-[#7a5600]' : 'bg-selva-100 text-selva-800')}>
                {it.n ?? (it.tono === 'alerta' ? '!' : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />)}
              </span>
              <span className="min-w-0 flex-1 text-sm text-tinta">{t(it.texto, it.vars)}</span>
              {it.href && <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-pizarra transition-transform group-hover:translate-x-0.5" aria-hidden />}
            </>
          );
          return (
            <li key={i}>
              {it.href
                ? <Link href={it.href} className="group flex items-start gap-3 rounded-xl p-2 hover:bg-arena">{body}</Link>
                : <div className="flex items-start gap-3 rounded-xl p-2">{body}</div>}
            </li>
          );
        }) : (
          <li className="flex items-center gap-2 rounded-xl bg-selva-50 p-3 text-sm text-selva-900"><CheckCircle2 className="h-4 w-4 text-selva-600" aria-hidden />{t('Todo al día. Nada pendiente aquí.')}</li>
        )}
      </ul>
    </aside>
  );
}

/** Tablero + asistente: a la derecha desde 2xl; arriba en pantallas menores. */
export function ConAsistente({ children, asistente }: { children: React.ReactNode; asistente: React.ReactNode }) {
  return (
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 2xl:order-1">{children}</div>
      <div className="2xl:order-2"><div className="2xl:sticky 2xl:top-24">{asistente}</div></div>
    </div>
  );
}
