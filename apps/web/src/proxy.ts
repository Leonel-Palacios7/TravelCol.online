import { NextResponse, type NextRequest } from 'next/server';
import { rutaApagada } from './lib/modulos';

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

/** Origen de la analítica sin cookies (Plausible/Umami), si está configurada. */
export function analyticsOrigin(src = process.env.NEXT_PUBLIC_ANALYTICS_SRC) {
  try {
    return src ? new URL(src).origin : '';
  } catch {
    return '';
  }
}

export function buildCsp(nonce: string, isDev = process.env.NODE_ENV === 'development') {
  const analytics = analyticsOrigin();
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    // Teselas del mapa de negocios (Leaflet + OpenStreetMap). Ver docs/directorio-negocios.md.
    `img-src 'self' data: blob: ${MAP_TILES_ORIGIN}`,
    "font-src 'self'",
    `connect-src 'self'${analytics ? ` ${analytics}` : ''}`,
    `form-action 'self' ${WOMPI_CHECKOUT_ORIGIN}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

const PRIVADAS = /^\/(cuenta|proveedor|admin|reservas)(\/|$)/;

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  // Módulo apagado (MODULO_*=false): sus páginas responden 404 como si no existieran.
  const response = rutaApagada(request.nextUrl.pathname)
    ? NextResponse.rewrite(new URL('/_modulo-no-disponible', request.url), { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  // Áreas privadas: sin caché del navegador. Así, tras cerrar sesión, el botón "Atrás" vuelve a pedir
  // la página al servidor, que ya no ve la sesión y manda a iniciar sesión.
  if (PRIVADAS.test(request.nextUrl.pathname)) {
    response.headers.set('Cache-Control', 'private, no-store, no-cache, max-age=0, must-revalidate');
  }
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
