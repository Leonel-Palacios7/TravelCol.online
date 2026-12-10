import { NextResponse } from 'next/server';
import { DESTINOS } from '@/lib/destinos';
import { consultaOverpass, lugaresDeOverpass, type ElementoOsm, type Lugar } from '@/lib/lugares';

/** Una semana: los bancos y entidades públicas cambian poco y Overpass pide no consultar de más. */
const UNA_SEMANA = 7 * 24 * 3600;
const OVERPASS = process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter';

/** Puntos de prueba (solo con LUGARES_DEMO=1, para las pruebas automáticas sin internet). */
function demo(centro: { lat: number; lng: number }): Lugar[] {
  const d = (n: number) => +(n * 0.0012).toFixed(6);
  return [
    { id: 'demo/1', tipo: 'banco', nombre: 'Banco de prueba (DEMO)', detalle: ['Banco', 'Bank'], lat: centro.lat + d(1), lng: centro.lng + d(1) },
    { id: 'demo/2', tipo: 'alcaldia', nombre: 'Alcaldía de prueba (DEMO)', lat: centro.lat - d(1), lng: centro.lng },
    { id: 'demo/3', tipo: 'policia', nombre: 'Estación de policía de prueba (DEMO)', lat: centro.lat, lng: centro.lng - d(1) },
    { id: 'demo/4', tipo: 'salud', nombre: 'Hospital de prueba (DEMO)', detalle: ['Hospital', 'Hospital'], lat: centro.lat + d(2), lng: centro.lng - d(1) },
    { id: 'demo/5', tipo: 'colegio', nombre: 'Colegio de prueba (DEMO)', detalle: ['Colegio', 'School'], lat: centro.lat - d(2), lng: centro.lng + d(2) },
    { id: 'demo/6', tipo: 'mercado', nombre: 'Plaza de mercado de prueba (DEMO)', lat: centro.lat + d(3), lng: centro.lng + d(3) },
    { id: 'demo/7', tipo: 'entidad', nombre: 'Registraduría de prueba (DEMO)', detalle: ['Oficina pública', 'Public office'], lat: centro.lat - d(3), lng: centro.lng - d(2) },
  ];
}

export async function GET(_req: Request, { params }: { params: Promise<{ municipio: string }> }) {
  const { municipio } = await params;
  const centro = /^[a-z0-9-]{2,60}$/.test(municipio) ? DESTINOS[municipio]?.centro : undefined;
  if (!centro) return NextResponse.json({ lugares: [], fuente: null }, { status: 404 });
  if (process.env.LUGARES_DEMO === '1') return NextResponse.json({ lugares: demo(centro), fuente: 'demo' });
  try {
    const res = await fetch(OVERPASS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'TravelColOnline/1.0 (+https://travelcol.online)' },
      body: `data=${encodeURIComponent(consultaOverpass(centro))}`,
      next: { revalidate: UNA_SEMANA },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { elements?: ElementoOsm[] };
    return NextResponse.json(
      { lugares: lugaresDeOverpass(json.elements ?? []), fuente: 'OpenStreetMap' },
      { headers: { 'Cache-Control': `public, s-maxage=${UNA_SEMANA}, stale-while-revalidate=${UNA_SEMANA}` } },
    );
  } catch {
    // Sin conexión con OpenStreetMap: el mapa sigue funcionando sin esta capa.
    return NextResponse.json({ lugares: [], fuente: null }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
