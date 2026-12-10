import { NextResponse, type NextRequest } from 'next/server';
import { analyticsConfig } from './lib/analytics';

/**
 * Política de seguridad de contenido (CSP) estricta con un nonce por petición.
 *
 * - Scripts: solo los que llevan el nonce de esta respuesta ('strict-dynamic' permite que esos
 *   scripts carguen los fragmentos de Next.js). Sin 'unsafe-inline': un XSS inyectado no se ejecuta.
 * - Estilos: 'unsafe-inline' se mantiene porque React escribe atributos style="" que no admiten nonce;
 *   el riesgo de inyección de CSS es mucho menor que el de scripts.
 * - Formularios: solo hacia el mismo origen y el checkout de Wompi.
 *
 * Next.js lee el nonce de la cabecera de la petición y lo aplica a sus propios <script>. Por eso las
 * páginas se renderizan siempre en el servidor (ver `connection()` en app/layout.tsx).
 */
const MAP_TILES_ORIGIN = 'https://tile.openstreetmap.org';
const WOMPI_CHECKOUT_ORIGIN = process.env.NEXT_PUBLIC_WOMPI_CHECKOUT_ORIGIN ?? 'https://checkout.wompi.co';

export function buildCsp(
  nonce: string,
  isDev = process.env.NODE_ENV === 'development',
  analyticsOrigin = analyticsConfig()?.origin,
) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    // Teselas del mapa de negocios (Leaflet + OpenStreetMap). Ver docs/directorio-negocios.md.
    `img-src 'self' data: blob: ${MAP_TILES_ORIGIN}`,
    "font-src 'self'",
    // Service worker propio (public/sw.js): con 'strict-dynamic', script-src ignora 'self'.
    "worker-src 'self'",
    "manifest-src 'self'",
    // Analítica opcional (src/lib/analytics.ts): el script lleva nonce; aquí solo se permite su envío.
    `connect-src 'self'${analyticsOrigin ? ` ${analyticsOrigin}` : ''}`,
    `form-action 'self' ${WOMPI_CHECKOUT_ORIGIN}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Todo menos la API reenviada, los estáticos con hash y los archivos públicos.
      source: '/((?!api/|_next/static|_next/image|favicon\\.svg|illustrations/|robots\\.txt|sitemap\\.xml).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
