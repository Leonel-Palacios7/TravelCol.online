import path from 'node:path';
import type { NextConfig } from 'next';

const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
const WOMPI_CHECKOUT_ORIGIN = process.env.NEXT_PUBLIC_WOMPI_CHECKOUT_ORIGIN ?? 'https://checkout.wompi.co';

/**
 * Política de seguridad de contenido. 'unsafe-inline' en scripts es necesario para la hidratación
 * de Next.js sin nonces; endurecer con nonces es una tarea pendiente documentada (docs/seguridad.md).
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  `form-action 'self' ${WOMPI_CHECKOUT_ORIGIN}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  output: 'standalone',
  // Monorepo: el rastreo de archivos parte de la raíz para incluir paquetes del workspace.
  outputFileTracingRoot: path.join(__dirname, '../../'),
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@travelcol/contracts'],
  // Fotografías propias del sitio (/public/fotos) servidas en AVIF/WebP y en el tamaño justo.
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [60, 75],
    localPatterns: [{ pathname: '/fotos/**', search: '' }],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  compress: true,
  // El navegador habla con el mismo origen; Next reenvía /api/v1 a la API (cookies first-party).
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${API_INTERNAL_URL}/api/v1/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          ...(process.env.NODE_ENV === 'production'
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
