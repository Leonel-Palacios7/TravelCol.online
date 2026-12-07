import type { Metadata, Viewport } from 'next';
import { ViewTransition } from 'react';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/caveat/700.css';
import './globals.css';
import { Splash } from '@/components/motion/Splash';
import { RevealObserver } from '@/components/motion/RevealObserver';
import { BackToTop } from '@/components/motion/BackToTop';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE, SITE_NAME, organizacionJsonLd, sitioJsonLd } from '@/lib/seo';

const DESCRIPCION =
  'Planes, tours y experiencias turísticas en Colombia con anfitriones locales verificados y pago seguro. Cascadas, trapiches, fincas, avistamiento de aves y aventura en Villeta, Sasaima y La Vega (Cundinamarca).';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${SITE_NAME} · Tours, planes y experiencias en Colombia`, template: `%s · ${SITE_NAME}` },
  description: DESCRIPCION,
  applicationName: SITE_NAME,
  keywords: [
    'turismo en Colombia',
    'planes en Villeta',
    'tours Cundinamarca',
    'experiencias turísticas',
    'turismo rural',
    'cascadas Villeta',
    'qué hacer en Sasaima',
    'Laguna El Tabacal La Vega',
    'planes cerca de Bogotá',
    'trapiche panelero',
    'avistamiento de aves',
    'día de finca',
    'reservar tour en línea',
    'comercios locales',
  ],
  category: 'travel',
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { telephone: false, address: false, email: false },
  alternates: { canonical: '/', languages: { 'es-CO': '/' } },
  openGraph: {
    type: 'website',
    locale: 'es_CO',
    url: '/',
    siteName: SITE_NAME,
    title: `${SITE_NAME} · Tours, planes y experiencias en Colombia`,
    description: DESCRIPCION,
  },
  twitter: { card: 'summary_large_image', title: `${SITE_NAME} · Experiencias en Colombia`, description: DESCRIPCION },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f28c38' },
    { media: '(prefers-color-scheme: dark)', color: '#17403c' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light',
};

/**
 * Antes de pintar: marca que hay JavaScript (activa las animaciones de aparición) y oculta la
 * precarga si ya se vio en esta sesión. Lleva el nonce de la CSP.
 */
const SCRIPT_INICIAL =
  "document.documentElement.classList.add('js');try{if(sessionStorage.getItem('tc_splash_visto'))document.documentElement.classList.add('sin-splash')}catch(e){}";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Renderizado por petición: Next.js necesita la petición para poner el nonce de la CSP
  // (src/proxy.ts) en sus scripts. Una página prerenderizada quedaría bloqueada por la CSP.
  await connection();
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="es-CO" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: SCRIPT_INICIAL }} />
        <JsonLd data={[organizacionJsonLd(), sitioJsonLd()]} nonce={nonce} />
      </head>
      {/* suppressHydrationWarning: algunas extensiones del navegador añaden atributos al <body>
          (p. ej. location="localhost") antes de que React hidrate. Solo afecta a este nodo. */}
      <body className="min-h-dvh" suppressHydrationWarning>
        <Splash />
        <RevealObserver />
        <ViewTransition default="pagina">{children}</ViewTransition>
        <BackToTop />
      </body>
    </html>
  );
}
