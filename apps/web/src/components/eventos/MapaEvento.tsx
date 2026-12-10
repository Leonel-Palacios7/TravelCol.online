'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { agregarCapaServicios } from '@/components/mapas/capaServicios';
import { municipiosCercanos } from '@/lib/servicios-municipio';

/** Mapa pequeño (Leaflet + OpenStreetMap) con el punto del evento. */
export function MapaEvento({ lat, lng, titulo }: { lat: number; lng: number; titulo: string }) {
  const t = useT();
  const caja = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let mapa: import('leaflet').Map | null = null;
    let cancelado = false;
    import('leaflet')
      .then((L) => {
        if (cancelado) return;
        mapa = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView([lat, lng], 15);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        }).addTo(mapa);
        const icono = L.divIcon({ className: 'pin-sitio', html: '<span style="--pin:#e0762a"></span>', iconSize: [28, 28], iconAnchor: [14, 28] });
        L.marker([lat, lng], { icon: icono, title: titulo, zIndexOffset: 500 }).addTo(mapa);
        void agregarCapaServicios(L, mapa, municipiosCercanos([{ lat, lng }]), t, { leyenda: false });
      })
      .catch(() => setError(true));
    return () => {
      cancelado = true;
      mapa?.remove();
    };
  }, [lat, lng, titulo, t]);
  return (
    <div className="relative isolate overflow-hidden rounded-2xl ring-1 ring-selva-900/10">
      <div ref={caja} className="z-0 h-48 w-full bg-selva-50" role="region" aria-label={titulo} />
      {error && <p className="absolute inset-0 grid place-items-center bg-arena text-sm text-pizarra">{t('No pudimos cargar el mapa.')}</p>}
    </div>
  );
}
