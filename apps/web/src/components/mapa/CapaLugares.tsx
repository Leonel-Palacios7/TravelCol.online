'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Landmark } from 'lucide-react';
import { INFO_LUGAR, TIPOS_LUGAR, type Lugar, type TipoLugar } from '@/lib/lugares';
import { useIdioma } from '@/lib/i18n/cliente';
import { traductor } from '@/lib/i18n/idioma';
import { cn } from '@/lib/cn';

type L = typeof import('leaflet');
export interface MapaMontado { L: L; mapa: import('leaflet').Map }

/** Tipos que se ven al abrir el mapa; los colegios se encienden a mano para no llenar el mapa. */
const INICIALES: TipoLugar[] = ['banco', 'alcaldia', 'policia', 'salud', 'bomberos', 'transporte', 'entidad', 'mercado'];

/**
 * Capa de servicios del municipio (bancos, alcaldía, policía, salud, colegios…) para cualquier mapa
 * Leaflet. Los datos vienen de OpenStreetMap (ruta /api/lugares/[municipio], caché semanal) y solo se
 * muestran en los mapas. Devuelve la barra de filtros para ponerla debajo del mapa.
 */
export function useCapaLugares(municipio: string | undefined, montado: MapaMontado | null) {
  const idioma = useIdioma();
  const tr = traductor(idioma);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [fuente, setFuente] = useState<string | null>(null);
  const [activos, setActivos] = useState<Set<TipoLugar>>(() => new Set(INICIALES));
  const grupos = useRef(new Map<TipoLugar, import('leaflet').LayerGroup>());

  useEffect(() => {
    if (!municipio) return;
    let cancelado = false;
    fetch(`/api/lugares/${encodeURIComponent(municipio)}`)
      .then((r) => r.json() as Promise<{ lugares: Lugar[]; fuente: string | null }>)
      .then((d) => { if (!cancelado) { setLugares(d.lugares ?? []); setFuente(d.fuente); } })
      .catch(() => { if (!cancelado) setLugares([]); });
    return () => { cancelado = true; };
  }, [municipio]);

  // Crea los marcadores una vez por mapa y datos.
  useEffect(() => {
    if (!montado || !lugares?.length) return;
    const { L, mapa } = montado;
    const mapaGrupos = grupos.current;
    for (const tipo of TIPOS_LUGAR) {
      const info = INFO_LUGAR[tipo];
      const icono = L.divIcon({
        className: 'pin-lugar',
        html: `<span style="background:${info.color}">${info.letra}</span>`,
        iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -12],
      });
      const g = L.layerGroup();
      for (const l of lugares.filter((x) => x.tipo === tipo)) {
        const caja = document.createElement('div');
        caja.className = 'pin-popup';
        const cat = document.createElement('p');
        cat.className = 'pin-popup-cat';
        cat.textContent = l.detalle ? tr(l.detalle) : tr(info.nombre);
        const nombre = document.createElement('p');
        nombre.className = 'font-semibold';
        nombre.textContent = l.nombre;
        caja.append(cat, nombre);
        if (l.direccion) {
          const dir = document.createElement('p');
          dir.textContent = l.direccion;
          caja.append(dir);
        }
        const ir = document.createElement('a');
        ir.href = `https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`;
        ir.target = '_blank';
        ir.rel = 'noopener noreferrer';
        ir.textContent = tr('Cómo llegar', 'Directions');
        caja.append(ir);
        L.marker([l.lat, l.lng], { icon: icono, title: l.nombre, alt: l.nombre, keyboard: true, zIndexOffset: -200 }).bindPopup(caja).addTo(g);
      }
      mapaGrupos.set(tipo, g);
    }
    return () => {
      for (const g of mapaGrupos.values()) g.remove();
      mapaGrupos.clear();
    };
    // tr cambia con el idioma: se recrean los textos.
  }, [montado, lugares, tr]);

  // Muestra u oculta cada tipo.
  useEffect(() => {
    if (!montado) return;
    for (const [tipo, g] of grupos.current) {
      if (activos.has(tipo)) g.addTo(montado.mapa);
      else g.remove();
    }
  }, [montado, activos, lugares, tr]);

  const conteo = useMemo(() => {
    const c = new Map<TipoLugar, number>();
    for (const l of lugares ?? []) c.set(l.tipo, (c.get(l.tipo) ?? 0) + 1);
    return c;
  }, [lugares]);

  const leyenda = !municipio || !lugares?.length ? null : (
    <div className="mt-3 rounded-xl bg-white/80 p-3 ring-1 ring-selva-900/10" data-testid="capa-lugares">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-selva-800">
        <Landmark className="h-3.5 w-3.5" aria-hidden /> {tr('Servicios del municipio en el mapa', 'Town services on the map')}
      </p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={tr('Mostrar en el mapa', 'Show on the map')}>
        {TIPOS_LUGAR.filter((t) => conteo.get(t)).map((t) => {
          const on = activos.has(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => setActivos((prev) => { const n = new Set(prev); if (n.has(t)) n.delete(t); else n.add(t); return n; })}
              className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition', on ? 'bg-selva-900 text-white ring-selva-900' : 'bg-white text-tinta ring-selva-900/15 hover:ring-naranja-400')}
            >
              <span className="grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: INFO_LUGAR[t].color }} aria-hidden>{INFO_LUGAR[t].letra}</span>
              {tr(INFO_LUGAR[t].nombre)} <span className={on ? 'text-white/70' : 'text-pizarra'}>({conteo.get(t)})</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-pizarra">
        {fuente === 'demo'
          ? tr('Puntos de prueba.', 'Test points.')
          : tr('Datos de OpenStreetMap (colaborativos); confirma horarios antes de ir.', 'OpenStreetMap data (community-made); check opening hours before you go.')}
      </p>
    </div>
  );
  return { leyenda };
}
