/**
 * Lugares de servicio de cada municipio (bancos, alcaldía, policía, salud, colegios…) que se muestran
 * SOLO en los mapas. Se toman de OpenStreetMap con Overpass API desde el servidor y se guardan en caché
 * una semana (respeta la política de uso de Overpass). La ubicación del visitante no se usa aquí.
 */
import { par, type Par } from '@/lib/i18n/idioma';

export const TIPOS_LUGAR = ['banco', 'alcaldia', 'policia', 'salud', 'colegio', 'bomberos', 'transporte', 'entidad', 'mercado'] as const;
export type TipoLugar = (typeof TIPOS_LUGAR)[number];

export interface Lugar {
  id: string;
  tipo: TipoLugar;
  nombre: string;
  /** Detalle corto en español e inglés: cajero, hospital… */
  detalle?: Par;
  direccion?: string;
  lat: number;
  lng: number;
}

export const INFO_LUGAR: Record<TipoLugar, { nombre: Par; color: string; letra: string }> = {
  banco: { nombre: par('Bancos y cajeros', 'Banks and ATMs'), color: '#3f6fb5', letra: '$' },
  alcaldia: { nombre: par('Alcaldía', 'Town hall'), color: '#7a5bb0', letra: 'A' },
  policia: { nombre: par('Policía', 'Police'), color: '#24416b', letra: 'P' },
  salud: { nombre: par('Hospitales y salud', 'Hospitals and health'), color: '#c0392b', letra: '+' },
  colegio: { nombre: par('Colegios', 'Schools'), color: '#b8860b', letra: 'C' },
  bomberos: { nombre: par('Bomberos', 'Fire station'), color: '#d35400', letra: 'B' },
  transporte: { nombre: par('Terminal de transporte', 'Bus terminal'), color: '#17403c', letra: 'T' },
  entidad: { nombre: par('Entidades públicas', 'Public offices'), color: '#5b6b7a', letra: 'E' },
  mercado: { nombre: par('Plaza de mercado', 'Market square'), color: '#2e8b57', letra: 'M' },
};

/** Etiquetas de OpenStreetMap → tipo de lugar. */
export function tipoDeEtiquetas(t: Record<string, string>): { tipo: TipoLugar; detalle?: Par } | null {
  const a = t.amenity;
  if (a === 'bank') return { tipo: 'banco', detalle: par('Banco', 'Bank') };
  if (a === 'atm') return { tipo: 'banco', detalle: par('Cajero automático', 'ATM') };
  if (a === 'townhall') return { tipo: 'alcaldia' };
  if (a === 'police') return { tipo: 'policia' };
  if (a === 'hospital') return { tipo: 'salud', detalle: par('Hospital', 'Hospital') };
  if (a === 'clinic' || t.healthcare === 'centre') return { tipo: 'salud', detalle: par('Centro de salud', 'Health center') };
  if (a === 'school') return { tipo: 'colegio', detalle: par('Colegio', 'School') };
  if (a === 'college' || a === 'university') return { tipo: 'colegio', detalle: par('Educación superior', 'Higher education') };
  if (a === 'fire_station') return { tipo: 'bomberos' };
  if (a === 'bus_station') return { tipo: 'transporte' };
  if (a === 'marketplace') return { tipo: 'mercado' };
  if (a === 'courthouse') return { tipo: 'entidad', detalle: par('Juzgado', 'Courthouse') };
  if (a === 'post_office') return { tipo: 'entidad', detalle: par('Oficina de correo', 'Post office') };
  if (t.office === 'notary') return { tipo: 'entidad', detalle: par('Notaría', 'Notary') };
  if (t.office === 'government') return { tipo: 'entidad', detalle: par('Oficina pública', 'Public office') };
  return null;
}

/** Consulta Overpass: servicios en un radio alrededor del casco urbano. */
export function consultaOverpass(centro: { lat: number; lng: number }, radio = 5000) {
  const a = `around:${radio},${centro.lat},${centro.lng}`;
  return `[out:json][timeout:25];(nwr(${a})[amenity~"^(bank|atm|townhall|police|hospital|clinic|school|college|university|fire_station|bus_station|marketplace|courthouse|post_office)$"];nwr(${a})[healthcare=centre];nwr(${a})[office~"^(government|notary)$"];);out center tags 400;`;
}

export interface ElementoOsm { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }

/** Convierte la respuesta de Overpass en lugares, sin duplicados ni elementos sin nombre (salvo cajeros). */
export function lugaresDeOverpass(elementos: ElementoOsm[]): Lugar[] {
  const vistos = new Set<string>();
  const out: Lugar[] = [];
  for (const e of elementos) {
    const t = e.tags ?? {};
    const tipo = tipoDeEtiquetas(t);
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    if (!tipo || lat == null || lng == null) continue;
    const marca = t.brand ?? t.operator;
    const nombre = (t.name ?? (t.amenity === 'atm' ? marca : undefined))?.trim();
    if (!nombre) continue;
    const clave = `${tipo.tipo}:${nombre.toLowerCase()}:${lat.toFixed(4)}:${lng.toFixed(4)}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const calle = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' # ');
    out.push({
      id: `${e.type}/${e.id}`,
      tipo: tipo.tipo,
      nombre: nombre.slice(0, 120),
      detalle: tipo.detalle,
      direccion: calle || undefined,
      lat: +lat.toFixed(6),
      lng: +lng.toFixed(6),
    });
  }
  return out;
}
