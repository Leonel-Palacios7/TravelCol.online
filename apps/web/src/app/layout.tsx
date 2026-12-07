import type { Metadata, Viewport } from 'next';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/caveat/700.css';
import './globals.css';
import { Splash } from '@/components/layout/Splash';
import { Revelar } from '@/components/ui/Revelar';
import { KEYWORDS, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL, jsonLd, organizationLd } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} · ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: KEYWORDS,
  category: 'travel',
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { telephone: false, email: false, address: false },
  // Sin canonical global: cada página pública declara el suyo (un canonical '/' heredado
  // haría que los buscadores trataran todas las páginas como duplicadas del inicio).
  openGraph: {
    type: 'website',
    locale: 'es_CO',
    siteName: SITE_NAME,
    title: `${SITE_NAME} · ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [{ url: '/fotos/hero.jpg', width: 2000, height: 1333, alt: 'Palmas de cera entre la niebla de los Andes colombianos' }],
  },
  twitter: { card: 'summary_large_image', title: `${SITE_NAME} · ${SITE_TAGLINE}`, description: SITE_DESCRIPTION, images: ['/fotos/hero.jpg'] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  icons: { icon: '/favicon.svg', apple: '/favicon.svg' },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#f4803f',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" data-scroll-behavior="smooth">
      <head>
        {/* Datos estructurados de la organización y del sitio (búsqueda en el directorio). */}
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationLd())} />
      </head>
      <body className="min-h-dvh">
        <Splash />
        <Revelar />
        {children}
      </body>
    </html>
  );
}
