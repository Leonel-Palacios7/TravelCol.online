/**
 * Eventos de DEMOSTRACIÓN para el calendario (isDemo = true, título con «(DEMO)»).
 * Las fechas se calculan desde el día en que corre el seed para que siempre haya próximos
 * eventos. Organizadores, horarios y precios son ilustrativos: no son eventos reales.
 * Idempotente: actualiza por slug.
 */
import type { PrismaClient, EventCategory } from '../src/generated/prisma/client';

interface Demo {
  slug: string; destino: string; titulo: string; categoria: EventCategory; dias: number; hora: string; duracionH: number;
  lugar: string; direccion: string; lat: number; lng: number; precio: string; descripcion: string; destacado?: boolean;
}

const DEMOS: Demo[] = [
  { slug: 'demo-novena-navidena-parque-villeta', destino: 'villeta', titulo: 'Novena navideña en el parque (DEMO)', categoria: 'FIESTA', dias: 7, hora: '19:00', duracionH: 2, lugar: 'Parque principal de Villeta', direccion: 'Parque principal, frente a la iglesia', lat: 5.01129, lng: -74.47018, precio: 'Entrada libre', descripcion: 'Novena de aguinaldos con villancicos, natilla y buñuelos para compartir en familia bajo el alumbrado navideño del parque.', destacado: true },
  { slug: 'demo-mercado-campesino-la-vega', destino: 'la-vega', titulo: 'Mercado campesino de fin de semana (DEMO)', categoria: 'FERIA', dias: 3, hora: '07:00', duracionH: 7, lugar: 'Plaza de mercado de La Vega', direccion: 'Casco urbano, junto al parque principal', lat: 4.9973, lng: -74.3393, precio: 'Entrada libre', descripcion: 'Productores de las veredas venden frutas, quesos, amasijos, café y panela directamente al visitante.' },
  { slug: 'demo-concierto-musica-andina-sasaima', destino: 'sasaima', titulo: 'Concierto de música andina colombiana (DEMO)', categoria: 'CONCIERTO', dias: 10, hora: '17:00', duracionH: 3, lugar: 'Parque principal de Sasaima', direccion: 'Frente a la parroquia de San Nicolás de Tolentino', lat: 4.965, lng: -74.4347, precio: 'Entrada libre', descripcion: 'Bambucos, pasillos y guabinas con agrupaciones de la provincia del Gualivá al atardecer.' },
  { slug: 'demo-caminata-ecologica-laguna-tabacal', destino: 'la-vega', titulo: 'Caminata ecológica a la Laguna El Tabacal (DEMO)', categoria: 'DEPORTE', dias: 5, hora: '08:00', duracionH: 4, lugar: 'Laguna El Tabacal', direccion: 'Vereda El Tabacal, a unos 7 km del casco urbano', lat: 5.02937, lng: -74.32758, precio: '$25.000 por persona', descripcion: 'Recorrido guiado por senderos de bosque hasta la laguna, con charla sobre aves y el pueblo panche.' },
  { slug: 'demo-festival-gastronomico-panela-villeta', destino: 'villeta', titulo: 'Festival gastronómico de la panela (DEMO)', categoria: 'GASTRONOMIA', dias: 14, hora: '11:00', duracionH: 8, lugar: 'Polideportivo municipal de Villeta', direccion: 'Casco urbano de Villeta', lat: 5.0136, lng: -74.4718, precio: 'Entrada libre', descripcion: 'Trapiches de la región muestran el proceso de la panela; melao, alfandoques y cocina típica en puestos locales.' },
  { slug: 'demo-ano-nuevo-sasaima', destino: 'sasaima', titulo: 'Fiesta de fin de año en Sasaima (DEMO)', categoria: 'FIESTA', dias: 22, hora: '20:00', duracionH: 6, lugar: 'Parque principal de Sasaima', direccion: 'Casco urbano de Sasaima', lat: 4.965, lng: -74.4347, precio: 'Entrada libre', descripcion: 'Orquesta en vivo, pólvora controlada por el municipio y despedida del año en familia.' },
  { slug: 'demo-rodada-camino-real-villeta', destino: 'villeta', titulo: 'Rodada en bicicleta por el Camino Real (DEMO)', categoria: 'DEPORTE', dias: 18, hora: '06:30', duracionH: 5, lugar: 'Salida desde el parque principal', direccion: 'Parque principal de Villeta', lat: 5.00728, lng: -74.52062, precio: '$40.000 con hidratación', descripcion: 'Ruta de nivel intermedio por veredas y tramos del antiguo camino colonial hacia Guaduas, con acompañamiento.' },
  { slug: 'demo-feria-artesanal-la-vega', destino: 'la-vega', titulo: 'Feria artesanal y de emprendimiento (DEMO)', categoria: 'CULTURA', dias: 26, hora: '10:00', duracionH: 8, lugar: 'Parque principal de La Vega', direccion: 'Casco urbano de La Vega', lat: 4.9973, lng: -74.3393, precio: 'Entrada libre', descripcion: 'Artesanías, bisutería, dulces típicos y emprendimientos de la provincia, con música en vivo.' },
];

export async function seedDemoEventos(prisma: PrismaClient) {
  const destinos = await prisma.destination.findMany({ select: { id: true, slug: true } });
  const ids = new Map(destinos.map((d) => [d.slug, d.id]));
  const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bogota' }));
  let n = 0;
  for (const d of DEMOS) {
    const destinationId = ids.get(d.destino);
    if (!destinationId) continue;
    const f = new Date(hoy); f.setDate(f.getDate() + d.dias);
    const dia = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    const startsAt = new Date(`${dia}T${d.hora}:00-05:00`);
    const endsAt = new Date(startsAt.getTime() + d.duracionH * 3600_000);
    const data = {
      destinationId, title: d.titulo, category: d.categoria, description: d.descripcion, startsAt, endsAt, venue: d.lugar, address: d.direccion,
      latitude: d.lat, longitude: d.lng, priceInfo: d.precio, organizerName: 'Organizador de demostración', organizerEmail: 'eventos.demo@travelcol.local',
      organizerPhone: '3001234567', isFeatured: d.destacado ?? false, isDemo: true, status: 'PUBLISHED' as const, reviewedAt: new Date(),
    };
    await prisma.event.upsert({ where: { slug: d.slug }, create: { slug: d.slug, ...data }, update: data });
    n++;
  }
  return n;
}
