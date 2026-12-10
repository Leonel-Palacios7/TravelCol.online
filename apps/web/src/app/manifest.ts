import type { MetadataRoute } from 'next';

/** Manifiesto de la web instalable (pantalla de inicio). Ver components/pwa/InstalarApp.tsx. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'TravelCol.online · Villeta, Sasaima y La Vega',
    short_name: 'TravelCol',
    description: 'Comercios, experiencias y descuentos en Villeta, Sasaima y La Vega, con anfitriones locales verificados.',
    lang: 'es-CO',
    dir: 'ltr',
    start_url: '/?origen=instalada',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait-primary',
    background_color: '#fffaf5',
    theme_color: '#f28c38',
    categories: ['travel', 'lifestyle', 'shopping'],
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    shortcuts: [
      { name: 'Comercios', url: '/negocios', description: 'Directorio de comercios locales' },
      { name: 'Experiencias', url: '/experiencias', description: 'Tours y planes' },
      { name: 'Descuentos', url: '/descuentos' },
      { name: 'Mi cuenta', url: '/cuenta' },
    ],
  };
}
