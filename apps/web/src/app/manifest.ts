import type { MetadataRoute } from 'next';
import { moduloActivo } from '@/lib/modulos';

/** App instalable (PWA): se puede agregar a la pantalla de inicio del celular y abre sin barra del navegador. */
export default function manifest(): MetadataRoute.Manifest {
  const accesos: MetadataRoute.Manifest['shortcuts'] = [
    { name: 'Municipios', short_name: 'Municipios', url: '/destinos', description: 'Villeta, Sasaima y La Vega' },
    { name: 'Comercio local', short_name: 'Comercios', url: '/negocios', description: 'Tiendas, hoteles, restaurantes y más' },
    { name: 'Ofertas y descuentos', short_name: 'Ofertas', url: '/ofertas' },
  ];
  if (moduloActivo('experiencias')) accesos.push({ name: 'Experiencias', short_name: 'Experiencias', url: '/experiencias' });
  return {
    id: '/',
    name: 'TravelCol.online · Municipios, comercios y experiencias',
    short_name: 'TravelCol',
    description: 'Descubre los municipios de Cundinamarca, su comercio local, hospedajes y experiencias con anfitriones verificados.',
    lang: 'es-CO',
    dir: 'ltr',
    start_url: '/?origen=app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fffaf5',
    theme_color: '#f28c38',
    categories: ['travel', 'lifestyle', 'shopping'],
    shortcuts: accesos,
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
