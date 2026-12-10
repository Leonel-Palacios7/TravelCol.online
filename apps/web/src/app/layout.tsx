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
import { Analitica } from '@/components/layout/Analitica';
import { ZodEspanol } from '@/components/layout/ZodEspanol';
import { InstalarApp } from '@/components/layout/InstalarApp';
import { IdiomaProvider } from '@/lib/i18n/cliente';
import { getIdioma } from '@/lib/i18n/server';
import { LANG_HTML } from '@/lib/i18n/idioma';

const DESCRIPCION =
  'Villeta, Sasaima y La Vega (Cundinamarca) en un solo lugar: droguerías, panaderías, hoteles, tiendas, supermercados y restaurantes con horario y WhatsApp, más experiencias con anfitriones locales y pago seguro.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${SITE_NAME} · Negocios y experiencias en Villeta, Sasaima y La Vega`, template: `%s · ${SITE_NAME}` },
  description: DESCRIPCION,
  applicationName: SITE_NAME,
  keywords: [
    'negocios en Villeta',
    'droguerías en Villeta',
    'hoteles en Sasaima',
    'comercio en La Vega Cundinamarca',
    'directorio de negocios Cundinamarca',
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
    'ofertas Villeta',
    'glamping Sasaima',
    'parapente Cundinamarca',
    'cabalgatas Villeta',
    'hoteles en La Vega Cundinamarca',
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
    title: `${SITE_NAME} · Negocios y experiencias en Villeta, Sasaima y La Vega`,
    description: DESCRIPCION,
  },
  twitter: { card: 'summary_large_image', title: `${SITE_NAME} · Villeta, Sasaima y La Vega`, description: DESCRIPCION },
  // Verificación de Google Search Console y Bing Webmaster: se configuran por variable de entorno.
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } } : {}),
  },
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
  colorScheme: 'light dark',
};

/**
 * Antes de pintar: marca que hay JavaScript (activa las animaciones de aparición) y oculta la
 * precarga si ya se vio en esta sesión. Lleva el nonce de la CSP.
 */
const SCRIPT_INICIAL =
  "var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('tc_splash_visto'))d.classList.add('sin-splash')}catch(e){}" +
  // Tema: el guardado por la persona o, si no eligió, el del sistema. Antes de pintar, sin parpadeo.
  "try{var t=localStorage.getItem('tc_tema');if(t!=='claro'&&t!=='oscuro')t=matchMedia('(prefers-color-scheme: dark)').matches?'oscuro':'claro';d.dataset.theme=t==='oscuro'?'dark':'light'}catch(e){d.dataset.theme='light'}";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Renderizado por petición: Next.js necesita la petición para poner el nonce de la CSP
  // (src/proxy.ts) en sus scripts. Una página prerenderizada quedaría bloqueada por la CSP.
  await connection();
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const idioma = await getIdioma();
  return (
    <html lang={LANG_HTML[idioma]} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: SCRIPT_INICIAL }} />
        <JsonLd data={[organizacionJsonLd(), sitioJsonLd()]} nonce={nonce} />
        <Analitica nonce={nonce} />
      </head>
      {/* Algunas extensiones del navegador agregan atributos al body antes de hidratar. */}
      <body className="min-h-dvh" suppressHydrationWarning>
        <IdiomaProvider idioma={idioma}>
        <ZodEspanol />
        <Splash />
        <RevealObserver />
        <ViewTransition default="pagina">{children}</ViewTransition>
        <BackToTop />
        <InstalarApp />
        </IdiomaProvider>
      </body>
    </html>
  );
}
