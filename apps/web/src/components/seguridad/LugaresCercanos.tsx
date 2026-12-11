'use client';

import { useEffect, useState } from 'react';
import { Building2, Bus, Flame, HeartPulse, LocateFixed, Navigation, Share2, Shield } from 'lucide-react';
import { useTr } from '@/lib/i18n/cliente';
import { INFO_LUGAR, type Lugar, type TipoLugar } from '@/lib/lugares';
import { distanciaKm } from '@/lib/pueblo-seguro';
import { cn } from '@/lib/cn';

/** Tipos de lugar útiles en una emergencia, en orden de importancia. */
const TIPOS: Array<{ tipo: TipoLugar; icono: typeof Shield }> = [
  { tipo: 'salud', icono: HeartPulse },
  { tipo: 'policia', icono: Shield },
  { tipo: 'bomberos', icono: Flame },
  { tipo: 'alcaldia', icono: Building2 },
  { tipo: 'transporte', icono: Bus },
];

type Estado = 'cargando' | 'listo' | 'sin-datos';

/**
 * Hospitales, policía, bomberos, alcaldía y terminal del municipio (OpenStreetMap), con la ruta
 * para llegar. Si la persona lo permite, se ordenan por cercanía y puede compartir su ubicación
 * por WhatsApp. La ubicación no sale del navegador salvo en el mensaje que ella misma envía.
 */
export function LugaresCercanos({ municipio, centro }: { municipio: string; centro: { lat: number; lng: number } }) {
  const tr = useTr();
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [estado, setEstado] = useState<Estado>('cargando');
  const [yo, setYo] = useState<{ lat: number; lng: number } | null>(null);
  const [ubicando, setUbicando] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState(false);

  useEffect(() => {
    let vigente = true;
    fetch(`/api/lugares/${municipio}`)
      .then((r) => (r.ok ? r.json() : { lugares: [] }))
      .then((d: { lugares?: Lugar[] }) => {
        if (!vigente) return;
        const utiles = (d.lugares ?? []).filter((l) => TIPOS.some((t) => t.tipo === l.tipo));
        setLugares(utiles);
        setEstado(utiles.length ? 'listo' : 'sin-datos');
      })
      .catch(() => vigente && setEstado('sin-datos'));
    return () => { vigente = false; };
  }, [municipio]);

  const ubicar = () => {
    if (!('geolocation' in navigator)) return setErrorUbicacion(true);
    setUbicando(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setYo({ lat: p.coords.latitude, lng: p.coords.longitude }); setUbicando(false); setErrorUbicacion(false); },
      () => { setUbicando(false); setErrorUbicacion(true); },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  const referencia = yo ?? centro;
  const ordenados = [...lugares].sort((a, b) => distanciaKm(referencia, a) - distanciaKm(referencia, b));
  const mensaje = yo
    ? tr(`Estoy aquí: https://www.google.com/maps?q=${yo.lat.toFixed(6)},${yo.lng.toFixed(6)}`, `I am here: https://www.google.com/maps?q=${yo.lat.toFixed(6)},${yo.lng.toFixed(6)}`)
    : '';

  return (
    <section className="card p-6" data-testid="lugares-cercanos">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 font-display text-xl text-selva-900">{tr('Dónde pedir ayuda', 'Where to get help')}</h2>
        <button type="button" onClick={ubicar} className="btn-ghost inline-flex items-center gap-1.5 text-sm" disabled={ubicando}>
          <LocateFixed className="h-4 w-4" aria-hidden />{ubicando ? tr('Ubicando…', 'Locating…') : yo ? tr('Actualizar mi ubicación', 'Update my location') : tr('Ordenar por cercanía a mí', 'Sort by distance from me')}
        </button>
        {yo && (
          <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-1.5 text-sm" data-testid="compartir-ubicacion">
            <Share2 className="h-4 w-4" aria-hidden />{tr('Compartir mi ubicación', 'Share my location')}
          </a>
        )}
      </div>
      {errorUbicacion && <p className="mt-2 text-sm text-coral-600">{tr('No pudimos obtener tu ubicación. Revisa el permiso del navegador.', 'We could not get your location. Check your browser permission.')}</p>}
      <p className="mt-1 text-xs text-pizarra">
        {yo
          ? tr('Distancias en línea recta desde tu ubicación. Tu ubicación no se guarda ni se envía a TravelCol.', 'Straight-line distances from your location. Your location is not stored or sent to TravelCol.')
          : tr('Distancias en línea recta desde el parque principal.', 'Straight-line distances from the main square.')}
      </p>

      {estado === 'cargando' && <p className="mt-4 text-sm text-pizarra">{tr('Cargando lugares…', 'Loading places…')}</p>}
      {estado === 'sin-datos' && (
        <p className="mt-4 rounded-xl bg-crema p-4 text-sm text-tinta">
          {tr('No pudimos cargar los lugares del mapa en este momento. En cualquier emergencia marca 123.', 'We could not load map places right now. In any emergency, dial 123.')}
        </p>
      )}
      {estado === 'listo' && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ordenados.slice(0, 12).map((l) => {
            const Icono = TIPOS.find((t) => t.tipo === l.tipo)?.icono ?? Shield;
            const info = INFO_LUGAR[l.tipo];
            const km = distanciaKm(referencia, l);
            return (
              <li key={l.id} className="flex gap-3 rounded-xl bg-white p-4 ring-1 ring-selva-900/10" data-testid="lugar-ayuda">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: info.color }}><Icono className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-selva-900">{l.nombre}</p>
                  <p className="text-xs text-pizarra">
                    {tr(...(l.detalle ?? info.nombre))}
                    {l.direccion ? ` · ${l.direccion}` : ''}
                    {` · ${km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}`}
                  </p>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn('mt-1 inline-flex items-center gap-1 text-sm font-semibold text-anil-700 hover:underline')}
                  >
                    <Navigation className="h-3.5 w-3.5" aria-hidden />{tr('Cómo llegar', 'Directions')}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-pizarra">{tr('Datos: © colaboradores de OpenStreetMap.', 'Data: © OpenStreetMap contributors.')}</p>
    </section>
  );
}
