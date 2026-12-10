'use client';

import { useEffect, useRef } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import 'leaflet/dist/leaflet.css';
import type { GeoPoint } from '@/lib/types';

/** Centro de cada municipio para empezar el mapa del formulario. */
const CENTROS: Record<string, GeoPoint> = {
  villeta: { lat: 5.0136, lng: -74.4718 },
  sasaima: { lat: 4.965, lng: -74.4347 },
  'la-vega': { lat: 4.9973, lng: -74.3393 },
};

/**
 * El dueño toca el mapa para marcar dónde queda su negocio. No se usa la geolocalización del
 * navegador: la política de permisos del sitio la bloquea a propósito.
 */
export function SelectorUbicacion({ value, onChange, municipio }: { value: GeoPoint | null | undefined; onChange: (v: GeoPoint | null) => void; municipio?: string }) {
  const tr = useTr();
  const caja = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<import('leaflet').Map | null>(null);
  const marcadorRef = useRef<import('leaflet').Marker | null>(null);
  const LRef = useRef<typeof import('leaflet') | null>(null);
  const cambio = useRef(onChange);
  useEffect(() => { cambio.current = onChange; });

  // Crea el mapa una sola vez.
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let cancelado = false;
    void import('leaflet').then((L) => {
      if (cancelado) return;
      LRef.current = L;
      const mapa = L.map(el, { scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(mapa);
      mapa.on('click', (e) => {
        cambio.current({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) });
      });
      mapaRef.current = mapa;
      mapa.setView([CENTROS.villeta!.lat, CENTROS.villeta!.lng], 15);
      el.dispatchEvent(new Event('mapa-listo'));
    });
    return () => {
      cancelado = true;
      mapaRef.current?.remove();
      mapaRef.current = null;
      marcadorRef.current = null;
    };
  }, []);

  // Sincroniza el marcador y el centro con el valor y el municipio elegidos.
  useEffect(() => {
    const el = caja.current;
    const aplicar = () => {
      const L = LRef.current;
      const mapa = mapaRef.current;
      if (!L || !mapa) return;
      if (value) {
        const icono = L.divIcon({ className: 'pin-negocio', html: '<span></span>', iconSize: [30, 30], iconAnchor: [15, 30] });
        if (marcadorRef.current) marcadorRef.current.setLatLng([value.lat, value.lng]);
        else {
          marcadorRef.current = L.marker([value.lat, value.lng], { icon: icono, draggable: true, title: tr("Ubicación del negocio", "Business location") }).addTo(mapa);
          marcadorRef.current.on('dragend', () => {
            const p = marcadorRef.current!.getLatLng();
            cambio.current({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
          });
        }
        if (!mapa.getBounds().contains([value.lat, value.lng])) mapa.setView([value.lat, value.lng], 16);
      } else {
        marcadorRef.current?.remove();
        marcadorRef.current = null;
        const c = CENTROS[municipio ?? ''] ?? CENTROS.villeta!;
        mapa.setView([c.lat, c.lng], 15);
      }
    };
    aplicar();
    el?.addEventListener('mapa-listo', aplicar);
    return () => el?.removeEventListener('mapa-listo', aplicar);
  }, [value, municipio, tr]);

  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-xl ring-1 ring-selva-900/10">
        <div ref={caja} className="h-64 w-full bg-selva-50 sm:h-80" role="application" aria-label={tr("Mapa para marcar la ubicación del negocio", "Map to mark the business location")} data-testid="selector-ubicacion" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-pizarra">
        {value ? (
          <>
            <span>{tr("Marcado en", "Marked at")} {value.lat.toFixed(5)}, {value.lng.toFixed(5)}{tr(". Puedes arrastrar el pin para ajustarlo.", ". You can drag the pin to adjust it.")}</span>
            <button type="button" className="font-semibold text-coral-600 hover:underline" onClick={() => onChange(null)}>{tr("Quitar ubicación", "Remove location")}</button>
          </>
        ) : (
          <span>{tr("Toca el mapa en el punto donde queda tu negocio. Así aparecerá en el mapa del municipio.", "Tap the map where your business is. That’s how it will appear on the town map.")}</span>
        )}
      </div>
    </div>
  );
}
