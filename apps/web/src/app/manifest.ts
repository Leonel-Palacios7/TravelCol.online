import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TravelCol.online · Experiencias en Colombia',
    short_name: 'TravelCol',
    description: 'Tours, planes y experiencias turísticas con anfitriones locales verificados.',
    lang: 'es-CO',
    start_url: '/',
    display: 'standalone',
    background_color: '#fffaf5',
    theme_color: '#f28c38',
    categories: ['travel', 'lifestyle'],
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
