/** Datos y utilidades de SEO compartidos (metadatos, datos estructurados schema.org). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const SITE_NAME = 'TravelCol.online';
export const SITE_TAGLINE = 'Turismo auténtico y comercio local en Colombia';
export const SITE_DESCRIPTION =
  'Planea tu viaje por Colombia: reserva experiencias con anfitriones locales verificados, paga seguro y encuentra hoteles, restaurantes, droguerías, tiendas y todo el comercio del destino en un solo lugar.';

export const KEYWORDS = [
  'turismo en Colombia', 'experiencias turísticas', 'qué hacer en Villeta', 'turismo rural Cundinamarca', 'planes de fin de semana cerca de Bogotá',
  'cascadas en Villeta', 'ruta del trapiche panelero', 'avistamiento de aves', 'fincas de recreo', 'hoteles en Villeta',
  'directorio de negocios', 'tiendas de barrio', 'droguerías', 'restaurantes', 'comercio local', 'reservas en línea',
];

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** Serializa JSON-LD de forma segura para incrustarlo en <script> (evita cierre prematuro de etiqueta). */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'TravelAgency'],
        '@id': absoluteUrl('/#organizacion'),
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl('/favicon.svg'),
        image: absoluteUrl('/fotos/hero.jpg'),
        description: SITE_DESCRIPTION,
        areaServed: { '@type': 'Country', name: 'Colombia' },
        knowsLanguage: 'es-CO',
        currenciesAccepted: 'COP',
        paymentAccepted: 'Tarjeta de crédito, tarjeta débito, PSE, Nequi',
      },
      {
        '@type': 'WebSite',
        '@id': absoluteUrl('/#sitio'),
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: 'es-CO',
        publisher: { '@id': absoluteUrl('/#organizacion') },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: absoluteUrl('/negocios?q={search_term_string}') },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function breadcrumbLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function faqLd(items: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } })),
  };
}

/** Tipo schema.org más específico para cada categoría del directorio. */
export const BUSINESS_SCHEMA_TYPE: Record<string, string> = {
  'tiendas-de-barrio': 'ConvenienceStore',
  droguerias: 'Pharmacy',
  'hoteles-y-hospedajes': 'LodgingBusiness',
  licoreras: 'LiquorStore',
  panaderias: 'Bakery',
  supermercados: 'GroceryStore',
  restaurantes: 'Restaurant',
  cafeterias: 'CafeOrCoffeeShop',
  ferreterias: 'HardwareStore',
};
