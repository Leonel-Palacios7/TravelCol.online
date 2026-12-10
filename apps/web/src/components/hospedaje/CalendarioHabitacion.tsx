'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { addDays, todayInBogota } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/cn';

interface Dia { date: string; priceCop: number | null; closed: boolean; reserved: number }
interface Datos { room: { id: string; name: string; units: number; basePriceCop: number }; days: Dia[] }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const primeroDelMes = (d: string) => `${d.slice(0, 7)}-01`;
const sumarMes = (d: string, n: number) => {
  const [y, m] = d.split('-').map(Number) as [number, number];
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 10);
};
const finDelMes = (d: string) => addDays(sumarMes(d, 1), -1);

/**
 * Calendario mensual de una habitación: muestra precio, cupos y cierres por noche. El dueño elige
 * un rango tocando dos días y aplica un precio especial, lo cierra o lo reabre.
 */
export function CalendarioHabitacion({ businessId, roomId }: { businessId: string; roomId: string }) {
  const tr = useTr();
  const hoy = todayInBogota();
  const [mes, setMes] = useState(primeroDelMes(hoy));
  const [datos, setDatos] = useState<Datos | null>(null);
  const [desde, setDesde] = useState<string | null>(null);
  const [hasta, setHasta] = useState<string | null>(null);
  const [precio, setPrecio] = useState('');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  const cargar = useCallback(async (m: string) => {
    const r = await api<Datos>(`/me/businesses/${businessId}/rooms/${roomId}/calendar?from=${m}&to=${finDelMes(m)}`);
    return r;
  }, [businessId, roomId]);

  useEffect(() => {
    let vivo = true;
    cargar(mes).then((r) => { if (vivo) setDatos(r); }).catch(() => { if (vivo) setMsg({ t: tr("No pudimos cargar el calendario", "We couldn’t load the calendar"), ok: false }); });
    return () => { vivo = false; };
  }, [mes, cargar, version, tr]);

  const elegir = (d: string) => {
    if (d < hoy) return;
    if (!desde || (desde && hasta)) { setDesde(d); setHasta(null); return; }
    if (d < desde) { setHasta(desde); setDesde(d); } else setHasta(d);
  };
  const enRango = (d: string) => !!desde && (d === desde || (!!hasta && d >= desde && d <= hasta));

  const aplicar = async (cambio: { priceCop?: number | null; closed?: boolean }) => {
    if (!desde) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ days: number }>(`/me/businesses/${businessId}/rooms/${roomId}/calendar`, { method: 'PUT', body: { from: desde, to: hasta ?? desde, ...cambio } });
      setMsg({ t: `Listo: ${r.days} ${r.days === 1 ? 'noche actualizada' : 'noches actualizadas'}.`, ok: true });
      setDesde(null);
      setHasta(null);
      setPrecio('');
      setVersion((v) => v + 1);
    } catch (e) {
      setMsg({ t: e instanceof ClientApiError ? (e.fieldErrors[0]?.message ?? e.message) : tr("No se pudo guardar", "It couldn’t be saved"), ok: false });
    } finally {
      setBusy(false);
    }
  };

  const [y, m] = mes.split('-').map(Number) as [number, number];
  // Lunes primero: desplazamiento del primer día del mes.
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;

  return (
    <div className="rounded-xl2 bg-white p-4 ring-1 ring-selva-900/10" data-testid="calendario-habitacion">
      <div className="flex items-center justify-between">
        <button type="button" className="rounded-full p-2 hover:bg-arena disabled:opacity-40" onClick={() => setMes(sumarMes(mes, -1))} disabled={mes <= primeroDelMes(hoy)} aria-label={tr("Mes anterior", "Previous month")}>
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <p className="font-semibold text-selva-900 capitalize">{MESES[m - 1]} {y}</p>
        <button type="button" className="rounded-full p-2 hover:bg-arena disabled:opacity-40" onClick={() => setMes(sumarMes(mes, 1))} disabled={mes >= sumarMes(primeroDelMes(hoy), 11)} aria-label={tr("Mes siguiente", "Next month")}>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-pizarra" aria-hidden>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      {!datos ? (
        <p className="py-10 text-center text-sm text-pizarra"><Loader2 className="mx-auto h-5 w-5 animate-spin" aria-hidden />{tr("Cargando…", "Loading…")}</p>
      ) : (
        <div className="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label={`Noches de ${MESES[m - 1]}`}>
          {Array.from({ length: offset }, (_, i) => <span key={`v${i}`} />)}
          {datos.days.map((d) => {
            const pasado = d.date < hoy;
            const libres = datos.room.units - d.reserved;
            return (
              <button
                key={d.date}
                type="button"
                disabled={pasado}
                onClick={() => elegir(d.date)}
                aria-pressed={enRango(d.date)}
                aria-label={`${d.date}: ${d.closed ? 'cerrada' : `${libres} de ${datos.room.units} libres`}, ${formatCOP(d.priceCop ?? datos.room.basePriceCop)}`}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center rounded-lg p-1 text-[11px] leading-tight ring-1 transition',
                  pasado ? 'cursor-default bg-arena/50 text-pizarra/50 ring-transparent' : 'hover:ring-naranja-400',
                  d.closed ? 'bg-coral-100 text-coral-600 ring-coral-100' : d.reserved >= datos.room.units ? 'bg-selva-100 ring-selva-100' : 'bg-white ring-selva-900/10',
                  enRango(d.date) && 'ring-2 ring-naranja-500',
                )}
              >
                <span className="text-sm font-semibold">{Number(d.date.slice(8))}</span>
                {!pasado && (
                  <>
                    <span className={cn(d.priceCop ? 'font-semibold text-naranja-700' : 'text-pizarra')}>{d.closed ? 'Cerrada' : `${Math.round((d.priceCop ?? datos.room.basePriceCop) / 1000)}k`}</span>
                    {!d.closed && <span className="text-pizarra">{libres}/{datos.room.units}</span>}
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
      <p className="mt-2 text-xs text-pizarra">{tr("Toca un día y luego otro para elegir un rango. Precio en miles de pesos; «libres/total» son las habitaciones sin reservar.", "Tap one day and then another to choose a range. Prices in thousands of pesos; “free/total” are the rooms not yet booked.")}</p>
      {desde && (
        <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-naranja-50 p-3">
          <p className="w-full text-sm font-semibold text-selva-900">{tr("Del", "From")} {desde} {tr("al", "to")} {hasta ?? desde}</p>
          <div>
            <label htmlFor={`precio-${roomId}`} className="label">{tr("Precio especial por noche", "Special price per night")}</label>
            <input id={`precio-${roomId}`} inputMode="numeric" className="input w-40" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="220000" />
          </div>
          <button type="button" className="btn-primary" disabled={busy || !precio} onClick={() => aplicar({ priceCop: Number(precio.replace(/\D/g, '')) })}>{tr("Aplicar precio", "Apply price")}</button>
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => aplicar({ priceCop: null })}>{tr("Volver al precio base", "Back to base price")}</button>
          <button type="button" className="btn-danger" disabled={busy} onClick={() => aplicar({ closed: true })}>{tr("Cerrar noches", "Close nights")}</button>
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => aplicar({ closed: false })}>{tr("Reabrir", "Reopen")}</button>
        </div>
      )}
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={cn('mt-2 text-sm', msg.ok ? 'text-selva-800' : 'text-coral-600')}>{msg.t}</p>}
    </div>
  );
}
