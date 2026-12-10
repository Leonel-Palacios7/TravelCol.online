'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Loader2, Navigation } from 'lucide-react';
import type { SitioTuristico } from '@/lib/destinos';
import { MapaDeFiesta } from '@/components/fiesta/ModoFiesta';
import { agregarCapaServicios } from '@/components/mapas/capaServicios';
import { municipiosCercanos } from '@/lib/servicios-municipio';

const COLOR: Record<SitioTuristico['tipo'], string> = {
  Agua: '#2f80c9', Naturaleza: '#2a645e', Mirador: '#7a5bd6', Aventura: '#d9701c', Cultura: '#b9473a', Gastronomía: '#c58a12', Religioso: '#6b5b4b',
};

/** Distancia en línea recta (haversine), en km. */
function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

const comoLlegar = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

/**
 * Mapa real de los sitios turísticos del municipio con Leaflet + OpenStreetMap (gratis, sin llave).
 * «Mi ubicación» sigue tu posición en tiempo real (GPS del navegador, nunca se envía al servidor)
 * y muestra a cuántos km está cada sitio; «Cómo llegar» abre la ruta en Google Maps sin costo.
 */
export function MapaSitios({ sitios, centro, municipio }: { sitios: SitioTuristico[]; centro?: { lat: number; lng: number }; municipio: string }) {
  const t = useT();
  const caja = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<import('leaflet').Map | null>(null);
  const yoRef = useRef<{ marca: import('leaflet').CircleMarker; precision: import('leaflet').Circle } | null>(null);
  const seguir = useRef<number | null>(null);
  const [yo, setYo] = useState<{ lat: number; lng: number } | null>(null);
  const [estado, setEstado] = useState<'off' | 'buscando' | 'on' | 'error'>('off');
  const [error, setError] = useState(false);
  const conPunto = sitios.filter((s) => s.punto);
  const sinPunto = sitios.filter((s) => !s.punto);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let cancelado = false;
    const montar = async () => {
      try {
        const L = await import('leaflet');
        if (cancelado) return;
        const mapa = L.map(el, { scrollWheelZoom: false });
        mapaRef.current = mapa;
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        }).addTo(mapa);
        mapa.on('click', () => mapa.scrollWheelZoom.enable());
        mapa.on('mouseout', () => mapa.scrollWheelZoom.disable());
        const puntos: Array<[number, number]> = [];
        for (const s of conPunto) {
          const p = s.punto!;
          const icono = L.divIcon({
            className: 'pin-sitio',
            html: `<span style="--pin:${COLOR[s.tipo]}"></span>`,
            iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -26],
          });
          // Contenido como nodos del DOM (nunca HTML con datos).
          const c = document.createElement('div');
          c.className = 'pin-popup';
          const cat = document.createElement('p'); cat.className = 'pin-popup-cat'; cat.textContent = t(s.tipo);
          const n = document.createElement('strong'); n.textContent = t(s.nombre); n.style.display = 'block'; n.style.color = 'var(--color-selva-900)';
          const d = document.createElement('p'); d.textContent = t(s.detalle);
          c.append(cat, n, d);
          if (p.aprox) { const a = document.createElement('p'); a.textContent = t('Ubicación aproximada (zona).'); a.style.fontStyle = 'italic'; c.append(a); }
          const ir = document.createElement('a'); ir.href = comoLlegar(p); ir.target = '_blank'; ir.rel = 'noopener'; ir.textContent = t('Cómo llegar →'); ir.style.color = 'var(--color-naranja-700)';
          c.append(ir);
          L.marker([p.lat, p.lng], { icon: icono, title: t(s.nombre), alt: t(s.nombre), keyboard: true }).bindPopup(c).addTo(mapa);
          if (p.aprox) L.circle([p.lat, p.lng], { radius: 350, color: COLOR[s.tipo], weight: 1, dashArray: '4 4', fillOpacity: 0.06 }).addTo(mapa);
          puntos.push([p.lat, p.lng]);
        }
        if (puntos.length) mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 14 });
        else if (centro) mapa.setView([centro.lat, centro.lng], 13);
        // Solo los servicios de ESTE municipio (el más cercano a su centro).
        if (centro) await agregarCapaServicios(L, mapa, municipiosCercanos([centro], 1), t);
      } catch {
        if (!cancelado) setError(true);
      }
    };
    const obs = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { obs.disconnect(); void montar(); } }, { rootMargin: '200px' });
    obs.observe(el);
    return () => {
      cancelado = true;
      obs.disconnect();
      if (seguir.current != null) navigator.geolocation.clearWatch(seguir.current);
      mapaRef.current?.remove();
      mapaRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function ubicarme() {
    if (estado === 'on') {
      if (seguir.current != null) navigator.geolocation.clearWatch(seguir.current);
      seguir.current = null;
      yoRef.current?.marca.remove();
      yoRef.current?.precision.remove();
      yoRef.current = null;
      setYo(null);
      setEstado('off');
      return;
    }
    if (!('geolocation' in navigator)) { setEstado('error'); return; }
    setEstado('buscando');
    const L = await import('leaflet');
    let primera = true;
    seguir.current = navigator.geolocation.watchPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setYo(p);
        setEstado('on');
        const mapa = mapaRef.current;
        if (!mapa) return;
        if (!yoRef.current) {
          yoRef.current = {
            precision: L.circle([p.lat, p.lng], { radius: pos.coords.accuracy, color: '#2f80c9', weight: 1, fillOpacity: 0.12 }).addTo(mapa),
            marca: L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2f80c9', fillOpacity: 1 }).bindTooltip('Estás aquí').addTo(mapa),
          };
        } else {
          yoRef.current.marca.setLatLng([p.lat, p.lng]);
          yoRef.current.precision.setLatLng([p.lat, p.lng]).setRadius(pos.coords.accuracy);
        }
        if (primera) {
          primera = false;
          const pts = [[p.lat, p.lng] as [number, number], ...conPunto.map((s) => [s.punto!.lat, s.punto!.lng] as [number, number])];
          mapa.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 14 });
        }
      },
      () => setEstado('error'),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  }

  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="relative overflow-hidden rounded-2xl shadow-tarjeta ring-1 ring-selva-900/10">
        <div ref={caja} className="h-[460px] w-full bg-selva-50" role="region" aria-label={t('Mapa de sitios turísticos de {p0}', { p0: municipio })} />
        <MapaDeFiesta />
        <button
          type="button"
          onClick={() => void ubicarme()}
          className="absolute right-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-selva-900 shadow-lg ring-1 ring-selva-900/10 hover:bg-naranja-50"
          aria-pressed={estado === 'on'}
        >
          {estado === 'buscando' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className={`h-4 w-4 ${estado === 'on' ? 'text-[#2f80c9]' : ''}`} aria-hidden />}
          {estado === 'on' ? t('Siguiéndote en vivo') : t('Mi ubicación')}
        </button>
        {error && <p className="absolute inset-x-3 bottom-3 z-[500] rounded-xl bg-white/95 p-3 text-sm">{t('No pudimos cargar el mapa. Revisa tu conexión.')}</p>}
        {estado === 'error' && <p role="alert" className="absolute inset-x-3 bottom-3 z-[500] rounded-xl bg-white/95 p-3 text-sm text-coral-600">{t('No pudimos obtener tu ubicación. Revisa el permiso de ubicación del navegador.')}</p>}
      </div>
      <div>
        <ul className="grid gap-2" aria-label={t('Sitios en el mapa')}>
          {conPunto
            .map((s) => ({ s, km: yo ? distanciaKm(yo, s.punto!) : null }))
            .sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
            .map(({ s, km }) => (
              <li key={s.nombre} className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm ring-1 ring-selva-900/5">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLOR[s.tipo] }} aria-hidden />
                <button type="button" className="min-w-0 flex-1 truncate text-left font-semibold text-selva-900 hover:text-naranja-700" onClick={() => mapaRef.current?.flyTo([s.punto!.lat, s.punto!.lng], 15)}>
                  {t(s.nombre)}{s.punto!.aprox && <span className="font-normal text-pizarra"> {t('· zona')}</span>}
                </button>
                {km != null && <span className="shrink-0 font-mono text-xs text-pizarra">{km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</span>}
                <a href={comoLlegar(s.punto!)} target="_blank" rel="noopener" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline" aria-label={t('Cómo llegar a {nombre}', { nombre: t(s.nombre) })}>
                  <Navigation className="h-3.5 w-3.5" aria-hidden />{t('Ir')}
                </a>
              </li>
            ))}
        </ul>
        {sinPunto.length > 0 && (
          <p className="mt-3 text-xs text-pizarra">
            {t('Sin punto exacto en el mapa (pregunta en el pueblo o a un guía local): {lista}.', { lista: sinPunto.map((s) => t(s.nombre)).join(', ') })}
          </p>
        )}
        <p className="mt-2 text-xs text-pizarra">{t('Mapa: © colaboradores de OpenStreetMap. Tu ubicación solo se usa en tu navegador y no se guarda.')}</p>
      </div>
    </div>
  );
}
