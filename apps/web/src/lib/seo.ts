/** Utilidades de SEO: URL canónica del sitio y datos estructurados (schema.org) compartidos. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const SITE_NAME = 'TravelCol.online';
/** Correo de contacto público (sección de contacto, pie de página y datos estructurados). */
export const CONTACT_EMAIL = 'leovanx5@gmail.com';

export const abs = (ruta: string) => (ruta.startsWith('http') ? ruta : `${SITE}${ruta.startsWith('/') ? '' : '/'}${ruta}`);

export function organizacionJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${SITE}/#organizacion`,
    name: SITE_NAME,
    url: SITE,
    logo: abs('/icon'),
    description: 'Marketplace de experiencias turísticas en Colombia con anfitriones locales verificados. Destino piloto: Villeta, Cundinamarca.',
    areaServed: { '@type': 'Country', name: 'Colombia' },
    address: { '@type': 'PostalAddress', addressLocality: 'Villeta', addressRegion: 'Cundinamarca', addressCountry: 'CO' },
    knowsLanguage: 'es-CO',
    currenciesAccepted: 'COP',
    paymentAccepted: 'Tarjeta de crédito, tarjeta débito, PSE, Nequi, Daviplata',
    email: CONTACT_EMAIL,
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT_EMAIL, availableLanguage: ['es'] },
  };
}

export function sitioJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE}/#sitio`,
    name: SITE_NAME,
    url: SITE,
    inLanguage: 'es-CO',
    publisher: { '@id': `${SITE}/#organizacion` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE}/experiencias?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** Migas de pan para resultados enriquecidos. */
export function migasJsonLd(items: Array<{ nombre: string; ruta: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nombre, item: abs(it.ruta) })),
  };
}
