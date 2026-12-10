'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import { MapaDeFiesta } from '@/components/fiesta/ModoFiesta';
import { agregarCapaServicios } from '@/components/mapas/capaServicios';
import { municipiosCercanos } from '@/lib/servicios-municipio';
import 'leaflet/dist/leaflet.css';
import type { BusinessPin } from '@/lib/types';
import { cn } from '@/lib/cn';

/**
 * Mapa de comercios con Leaflet y teselas de OpenStreetMap. Se carga solo cuando el mapa entra en
 * pantalla (Leaflet pesa ~40 KB) y los textos de las ventanas se crean como nodos del DOM, nunca como
 * HTML, para que un nombre de negocio no pueda inyectar código.
 */
export function MapaNegocios({ pins, className, alto = 'h-[420px]', titulo = 'Mapa de comercios' }: { pins: BusinessPin[]; className?: string; alto?: string; titulo?: string }) {
  const t = useT();
  const caja = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const el = caja.current;
    if (!el || !pins.length) return;
    let mapa: import('leaflet').Map | undefined;
    let cancelado = false;

    const montar = async () => {
      try {
        const L = await import('leaflet');
        if (cancelado) return;
        mapa = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        }).addTo(mapa);
        // Rueda del ratón solo tras un clic: no "atrapa" el desplazamiento de la página.
        mapa.on('click', () => mapa?.scrollWheelZoom.enable());
        mapa.on('mouseout', () => mapa?.scrollWheelZoom.disable());

        const icono = L.divIcon({ className: 'pin-negocio', html: '<span></span>', iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] });
        const puntos: Array<[number, number]> = [];
        for (const p of pins) {
          const contenido = document.createElement('div');
          contenido.className = 'pin-popup';
          const cat = document.createElement('p');
          cat.className = 'pin-popup-cat';
          cat.textContent = p.category.name;
          const enlace = document.createElement('a');
          enlace.href = `/negocios/${encodeURIComponent(p.slug)}`;
          enlace.textContent = p.name;
          const dir = document.createElement('p');
          dir.textContent = p.address;
          contenido.append(cat, enlace, dir);
          if (p.rating.count) {
            const cal = document.createElement('p');
            cal.className = 'pin-popup-cal';
            cal.textContent = `★ ${p.rating.avg.toFixed(1)} (${p.rating.count})`;
            contenido.append(cal);
          }
          L.marker([p.lat, p.lng], { icon: icono, title: p.name, alt: p.name, keyboard: true }).bindPopup(contenido).addTo(mapa);
          puntos.push([p.lat, p.lng]);
        }
        if (puntos.length === 1) mapa.setView(puntos[0]!, 16);
        else mapa.fitBounds(L.latLngBounds(puntos), { padding: [36, 36], maxZoom: 16 });
        // Servicios de cada municipio presente en el mapa (cada uno con los suyos).
        await agregarCapaServicios(L, mapa, municipiosCercanos(pins.map((p) => ({ lat: p.lat, lng: p.lng }))), t);
      } catch {
        if (!cancelado) setError(true);
      }
    };

    // Carga diferida: hasta que el mapa esté cerca de la pantalla.
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        obs.disconnect();
        void montar();
      }
    }, { rootMargin: '200px' });
    obs.observe(el);

    return () => {
      cancelado = true;
      obs.disconnect();
      mapa?.remove();
    };
  }, [pins, t]);

  if (!pins.length) return null;
  return (
    <div className={cn('relative isolate overflow-hidden rounded-xl2 shadow-tarjeta ring-1 ring-selva-900/10', className)}>
      <div ref={caja} className={cn('z-0 w-full bg-selva-50', alto)} role="region" aria-label={titulo} data-testid="mapa-negocios" />
      <MapaDeFiesta />
      {error && (
        <p className="absolute inset-0 grid place-items-center bg-arena p-6 text-center text-sm text-pizarra">{t('No pudimos cargar el mapa. Revisa tu conexión.')}</p>
      )}
    </div>
  );
}
