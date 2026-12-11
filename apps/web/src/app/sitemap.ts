import type { MetadataRoute } from 'next';
import { apiGet } from '@/lib/api-server';
import { rutaApagada } from '@/lib/modulos';
import { HISTORIAS } from '@/lib/historia';
import { DESTINOS } from '@/lib/destinos';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const revalidate = 3600;

interface Entries { services: Array<{ slug: string; updatedAt: string }>; destinations: string[]; providers: Array<{ slug: string }> }

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed = ['', '/experiencias', '/destinos', '/como-funciona', '/preguntas-frecuentes', '/proveedores', '/contacto', '/legal/terminos', '/legal/privacidad', '/legal/cancelaciones', '/legal/proveedores', '/creditos', '/negocios', '/negocios-en-linea', '/para-negocios', '/ofertas', '/legal/medios-de-pago', '/legal', '/legal/tus-datos', '/eventos', '/calendario-de-fiestas', '/paquetes', '/agencia-digital', '/mototaxi', '/para-alcaldias'];
  let e: Entries = { services: [], destinations: [], providers: [] };
  try {
    e = await apiGet<Entries>('/sitemap-entries', { auth: false, revalidate: 3600 });
  } catch {
    // Si la API no responde se publica solo el mapa estático.
  }
  // Las fichas de comercios llegan de su propio endpoint; si falla, el resto del mapa sigue.
  const businesses = await apiGet<Array<{ slug: string; updatedAt: string; destination?: { slug: string }; category?: { slug: string } }>>('/businesses/sitemap-entries', { auth: false, revalidate: 3600 }).catch(() => []);
  const eventos = await apiGet<{ items: Array<{ slug: string }> }>('/events?pageSize=48', { auth: false, revalidate: 3600 }).then((r) => r.items).catch(() => []);
  const todo: MetadataRoute.Sitemap = [
    ...fixed.map((p) => ({ url: `${SITE}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : p === '/experiencias' || p === '/destinos' ? 0.9 : p === '/negocios' ? 0.8 : 0.5 })),
    ...e.destinations.map((slug) => ({ url: `${SITE}/destinos/${slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...Object.keys(HISTORIAS).map((slug) => ({ url: `${SITE}/destinos/${slug}/historia`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...Object.keys(DESTINOS).map((slug) => ({ url: `${SITE}/destinos/${slug}/seguro`, changeFrequency: 'monthly' as const, priority: 0.5 })),
    ...eventos.map((ev) => ({ url: `${SITE}/eventos/${ev.slug}`, changeFrequency: 'daily' as const, priority: 0.6 })),
    ...e.services.map((s) => ({ url: `${SITE}/experiencias/${s.slug}`, lastModified: s.updatedAt, changeFrequency: 'daily' as const, priority: 0.8 })),
    ...e.providers.map((p) => ({ url: `${SITE}/operadores/${p.slug}` })),
    ...businesses.map((b) => ({ url: `${SITE}/negocios/${b.slug}`, lastModified: b.updatedAt, changeFrequency: 'weekly' as const, priority: 0.6 })),
    // Páginas locales «categoría en municipio» que tienen al menos un negocio activo.
    ...[...new Set(businesses.filter((b) => b.destination && b.category).map((b) => `/directorio/${b.destination!.slug}/${b.category!.slug}`))].map((ruta) => ({
      url: `${SITE}${ruta}`, changeFrequency: 'weekly' as const, priority: 0.7,
    })),
  ];
  // Sin las páginas de módulos apagados (MODULO_*=false).
  return todo.filter((x) => !rutaApagada(new URL(x.url).pathname));
}
