'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import type { SitioTuristico, TipoSitio } from '@/lib/destinos';
import { TIPOS_SITIO } from '@/lib/destinos';
import { TIPOS_SITIO_EN } from '@/lib/destinos-en';
import { useIdioma } from '@/lib/i18n/cliente';
import { traductor, type Tr } from '@/lib/i18n/idioma';
import { cn } from '@/lib/cn';
import { useCapaLugares, type MapaMontado } from '@/components/mapa/CapaLugares';

type Punto = { lat: number; lng: number };
type Yo = Punto & { precision: number };
type EstadoUbicacion = 'apagada' | 'buscando' | 'activa' | 'denegada' | 'no-disponible';

/** Distancia en km entre dos puntos (fórmula del haverseno). */
export function distanciaKm(a: Punto, b: Punto): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const formatoKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0).replace('.', ',')} km`);

/** Enlace de indicaciones gratuito (no usa llave de API): abre Google Maps en el navegador o la app. */
export const comoLlegarUrl = (p: Punto) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

/**
 * Mapa real de los sitios turísticos de un municipio, gratuito: Leaflet + teselas de OpenStreetMap
 * (sin llaves ni planes de pago). "En tiempo real" = la ubicación del viajero se sigue con la API de
 * geolocalización del navegador y se actualiza la distancia a cada sitio mientras se mueve. La
 * ubicación nunca sale del navegador: no se envía al servidor ni se guarda.
 */
export function MapaSitios({ sitios, centro, municipio, slug }: { sitios: SitioTuristico[]; centro?: Punto; municipio: string; /** Slug: agrega bancos, alcaldía, policía, salud y colegios. */ slug?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<import('leaflet').Map | null>(null);
  const LRef = useRef<typeof import('leaflet') | null>(null);
  const marcadores = useRef(new Map<string, import('leaflet').Marker>());
  const capaYo = useRef<import('leaflet').LayerGroup | null>(null);
  const vigilancia = useRef<number | null>(null);
  const primeraVez = useRef(true);
  const idioma = useIdioma();
  const tr = traductor(idioma);
  const tipos = idioma === 'en' ? TIPOS_SITIO_EN : TIPOS_SITIO;
  const [listo, setListo] = useState(false);
  const [error, setError] = useState(false);
  const [montado, setMontado] = useState<MapaMontado | null>(null);
  const { leyenda } = useCapaLugares(slug, montado);
  const [estado, setEstado] = useState<EstadoUbicacion>('apagada');
  const [yo, setYo] = useState<Yo | null>(null);

  const conPunto = sitios.filter((s): s is SitioTuristico & { punto: NonNullable<SitioTuristico['punto']> } => !!s.punto);
  const sinPunto = sitios.filter((s) => !s.punto);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let cancelado = false;
    const mapaMarcadores = marcadores.current;

    const montar = async () => {
      try {
        const L = await import('leaflet');
        if (cancelado) return;
        LRef.current = L;
        const mapa = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
        mapaRef.current = mapa;
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        }).addTo(mapa);
        mapa.on('click', () => mapa.scrollWheelZoom.enable());
        mapa.on('mouseout', () => mapa.scrollWheelZoom.disable());

        const puntos: Array<[number, number]> = [];
        for (const s of conPunto) {
          const icono = L.divIcon({ className: `pin-sitio pin-sitio--${s.tipo}`, html: '<span></span>', iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] });
          const m = L.marker([s.punto.lat, s.punto.lng], { icon: icono, title: s.nombre, alt: s.nombre, keyboard: true })
            .bindPopup(popupSitio(s, tr, tipos))
            .addTo(mapa);
          // Zona aproximada: círculo punteado del color del tipo de sitio.
          if (s.punto.zona) {
            const color = getComputedStyle(m.getElement() ?? document.body).getPropertyValue('--pin').trim() || '#f28c38';
            L.circle([s.punto.lat, s.punto.lng], { radius: 350, color, weight: 1.5, dashArray: '4 5', fillOpacity: 0.07, interactive: false }).addTo(mapa);
          }
          mapaMarcadores.set(s.nombre, m);
          puntos.push([s.punto.lat, s.punto.lng]);
        }
        if (puntos.length > 1) mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 15 });
        else if (puntos.length === 1) mapa.setView(puntos[0]!, 15);
        else if (centro) mapa.setView([centro.lat, centro.lng], 14);
        else mapa.setView([4.99, -74.4], 11);
        setListo(true);
        setMontado({ L, mapa });
      } catch {
        if (!cancelado) setError(true);
      }
    };

    const obs = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting)) {
        obs.disconnect();
        void montar();
      }
    }, { rootMargin: '200px' });
    obs.observe(el);

    return () => {
      cancelado = true;
      obs.disconnect();
      mapaMarcadores.clear();
      setMontado(null);
      mapaRef.current?.remove();
      mapaRef.current = null;
      capaYo.current = null;
    };
    // Los sitios vienen de datos estáticos del municipio: montar una sola vez por página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dibuja (o mueve) el punto azul del viajero cada vez que llega una posición nueva.
  useEffect(() => {
    const L = LRef.current;
    const mapa = mapaRef.current;
    if (!L || !mapa) return;
    if (!yo) {
      capaYo.current?.remove();
      capaYo.current = null;
      return;
    }
    capaYo.current?.remove();
    const icono = L.divIcon({ className: 'pin-yo', html: '<span></span>', iconSize: [20, 20], iconAnchor: [10, 10] });
    capaYo.current = L.layerGroup([
      L.circle([yo.lat, yo.lng], { radius: Math.min(yo.precision, 2000), color: '#2563eb', weight: 1, fillOpacity: 0.12 }),
      L.marker([yo.lat, yo.lng], { icon: icono, title: tr('Tu ubicación', 'Your location'), alt: tr('Tu ubicación', 'Your location'), interactive: false }),
    ]).addTo(mapa);
    if (primeraVez.current) {
      primeraVez.current = false;
      const todos: Array<[number, number]> = [[yo.lat, yo.lng], ...conPunto.map((s) => [s.punto.lat, s.punto.lng] as [number, number])];
      mapa.fitBounds(L.latLngBounds(todos), { padding: [40, 40], maxZoom: 15 });
    }
    // conPunto deriva de props estáticas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yo, listo]);

  useEffect(() => () => {
    if (vigilancia.current !== null) navigator.geolocation?.clearWatch(vigilancia.current);
  }, []);

  const activarUbicacion = () => {
    if (!('geolocation' in navigator)) {
      setEstado('no-disponible');
      return;
    }
    setEstado('buscando');
    primeraVez.current = true;
    vigilancia.current = navigator.geolocation.watchPosition(
      (pos) => {
        setYo({ lat: pos.coords.latitude, lng: pos.coords.longitude, precision: pos.coords.accuracy });
        setEstado('activa');
      },
      (err) => {
        setEstado(err.code === err.PERMISSION_DENIED ? 'denegada' : 'no-disponible');
        if (vigilancia.current !== null) navigator.geolocation.clearWatch(vigilancia.current);
        vigilancia.current = null;
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
  };

  const apagarUbicacion = () => {
    if (vigilancia.current !== null) navigator.geolocation.clearWatch(vigilancia.current);
    vigilancia.current = null;
    setYo(null);
    setEstado('apagada');
  };

  const enfocar = (nombre: string) => {
    const m = marcadores.current.get(nombre);
    const mapa = mapaRef.current;
    if (!m || !mapa) return;
    mapa.flyTo(m.getLatLng(), 15, { duration: 0.6 });
    m.openPopup();
    caja.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const ordenados = yo
    ? [...conPunto].sort((a, b) => distanciaKm(yo, a.punto) - distanciaKm(yo, b.punto))
    : conPunto;

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]" data-testid="mapa-sitios">
      <div>
      <div className="relative isolate overflow-hidden rounded-xl2 shadow-tarjeta ring-1 ring-selva-900/10">
        <div ref={caja} className="z-0 h-[360px] w-full bg-selva-50 sm:h-[460px]" role="region" aria-label={tr(`Mapa de sitios turísticos de ${municipio}`, `Map of attractions in ${municipio}`)} />
        {error && <p className="absolute inset-0 grid place-items-center bg-arena p-6 text-center text-sm text-pizarra">{tr('No pudimos cargar el mapa. Revisa tu conexión.', 'We couldn’t load the map. Check your connection.')}</p>}
        <div className="absolute top-3 right-3 z-[500]">
          {estado === 'activa' || estado === 'buscando' ? (
            <button type="button" onClick={apagarUbicacion} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold text-selva-900 shadow-tarjeta ring-1 ring-selva-900/10 hover:ring-naranja-500" data-testid="apagar-ubicacion">
              <X className="h-4 w-4" aria-hidden /> {tr('Dejar de seguirme', 'Stop following me')}
            </button>
          ) : (
            <button type="button" onClick={activarUbicacion} className="inline-flex items-center gap-1.5 rounded-full bg-naranja-500 px-3 py-2 text-xs font-semibold text-selva-950 shadow-tarjeta hover:bg-naranja-400" data-testid="activar-ubicacion">
              <LocateFixed className="h-4 w-4" aria-hidden /> {tr('Ver mi ubicación en tiempo real', 'Show my live location')}
            </button>
          )}
        </div>
      </div>
      {leyenda}
      </div>

      <aside className="card flex max-h-[460px] flex-col p-4 ring-1 ring-selva-900/5" aria-label={tr("Sitios en el mapa", "Places on the map")}>
        <p className="text-xs text-pizarra" role="status" aria-live="polite" data-testid="estado-ubicacion">
          {estado === 'apagada' && tr('Activa tu ubicación para ver a qué distancia está cada sitio. No la guardamos.', 'Turn on your location to see how far each place is. We don’t store it.')}
          {estado === 'buscando' && tr('Buscando tu ubicación…', 'Finding your location…')}
          {estado === 'activa' && yo && tr(`Siguiendo tu ubicación (precisión ±${Math.round(yo.precision)} m). Distancias en línea recta.`, `Following your location (accuracy ±${Math.round(yo.precision)} m). Straight-line distances.`)}
          {estado === 'denegada' && tr('No diste permiso de ubicación. Puedes activarlo en la configuración del navegador.', 'You didn’t allow location access. You can enable it in your browser settings.')}
          {estado === 'no-disponible' && tr('Tu navegador no pudo darnos la ubicación. Prueba con el GPS encendido.', 'Your browser couldn’t get your location. Try with GPS on.')}
        </p>
        <ul className="mt-3 -mr-2 flex-1 space-y-1 overflow-y-auto pr-2" data-testid="lista-sitios-mapa">
          {ordenados.map((s) => (
            <li key={s.nombre} className="flex items-start gap-2 rounded-lg p-2 hover:bg-naranja-50">
              <span className={cn('mt-1 h-3 w-3 shrink-0 rounded-full', COLOR_TIPO[s.tipo])} aria-hidden />
              <div className="min-w-0 flex-1">
                <button type="button" onClick={() => enfocar(s.nombre)} className="text-left text-sm font-semibold text-selva-900 hover:text-naranja-700">
                  {s.nombre}
                </button>
                {s.punto.zona && <span className="ml-1 text-xs text-pizarra">· {tr('zona', 'area')}</span>}
                <p className="text-xs text-pizarra">
                  {tipos[s.tipo]}
                  {yo && <span className="font-semibold text-selva-700" data-testid="distancia-sitio"> · {tr('a ', '')}{formatoKm(distanciaKm(yo, s.punto))}{tr('', ' away')}</span>}
                </p>
              </div>
              <a href={comoLlegarUrl(s.punto)} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full p-1.5 text-selva-700 hover:bg-white hover:text-naranja-700" aria-label={tr(`Cómo llegar a ${s.nombre}`, `Directions to ${s.nombre}`)} title={tr('Cómo llegar', 'Directions')}>
                <Navigation className="h-4 w-4" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
        {sinPunto.length > 0 && (
          <div className="mt-3 border-t border-selva-900/10 pt-3">
            <p className="text-xs font-semibold text-selva-900">{tr('Aún sin punto exacto en el mapa', 'No exact point on the map yet')}</p>
            <p className="mt-1 text-xs text-pizarra" data-testid="sitios-sin-punto">
              <MapPin className="mr-1 inline h-3 w-3" aria-hidden />
              {sinPunto.map((s) => s.nombre).join(' · ')}
            </p>
          </div>
        )}
        <p className="mt-3 text-[11px] text-pizarra">{tr('Ubicaciones aproximadas para orientarte; confirma la ruta con un guía local.', 'Approximate locations to help you get your bearings; confirm the route with a local guide.')}</p>
      </aside>
    </div>
  );
}

const COLOR_TIPO: Record<TipoSitio, string> = {
  agua: 'bg-sky-500',
  naturaleza: 'bg-selva-600',
  historia: 'bg-miel-500',
  aventura: 'bg-coral-500',
  cultura: 'bg-anil-500',
  mirador: 'bg-naranja-500',
};

/** Ventana del pin creada con nodos del DOM (nunca HTML en texto). */
function popupSitio(s: SitioTuristico & { punto: NonNullable<SitioTuristico['punto']> }, tr: Tr, tipos: Record<TipoSitio, string>): HTMLElement {
  const div = document.createElement('div');
  div.className = 'pin-popup';
  const tipo = document.createElement('p');
  tipo.className = 'pin-popup-cat';
  tipo.textContent = tipos[s.tipo];
  const nombre = document.createElement('strong');
  nombre.textContent = s.nombre;
  const desc = document.createElement('p');
  desc.textContent = s.descripcion;
  div.append(tipo, nombre, desc);
  if (s.dato) {
    const dato = document.createElement('p');
    dato.textContent = s.dato;
    div.append(dato);
  }
  const ir = document.createElement('a');
  ir.href = comoLlegarUrl(s.punto);
  ir.target = '_blank';
  ir.rel = 'noopener noreferrer';
  ir.textContent = tr('Cómo llegar →', 'Directions →');
  const fuente = document.createElement('p');
  fuente.className = 'pin-popup-fuente';
  fuente.textContent = `${s.punto.zona ? tr('Zona aproximada', 'Approximate area') : tr('Ubicación de referencia', 'Reference location')} · ${s.punto.fuente}`;
  div.append(ir, fuente);
  return div;
}
