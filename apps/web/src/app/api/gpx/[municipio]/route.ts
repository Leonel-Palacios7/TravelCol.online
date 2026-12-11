import { NextResponse } from 'next/server';
import { DESTINOS } from '@/lib/destinos';
import { gpxDeSitios } from '@/lib/gpx';
import { historiaDe } from '@/lib/historia';
import { SITE } from '@/lib/seo';

/** Descarga los sitios turísticos del municipio con punto en el mapa, como archivo GPX. */
export async function GET(_req: Request, { params }: { params: Promise<{ municipio: string }> }) {
  const { municipio } = await params;
  const ed = /^[a-z0-9-]{2,60}$/.test(municipio) ? DESTINOS[municipio] : undefined;
  if (!ed || !ed.sitios.some((s) => s.punto)) return NextResponse.json({ message: 'Municipio sin puntos en el mapa' }, { status: 404 });
  const nombre = historiaDe(municipio)?.nombre ?? municipio.charAt(0).toUpperCase() + municipio.slice(1);
  return new NextResponse(gpxDeSitios(nombre, ed.sitios, SITE, municipio), {
    headers: {
      'Content-Type': 'application/gpx+xml; charset=utf-8',
      'Content-Disposition': `attachment; filename="sitios-${municipio}.gpx"`,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
