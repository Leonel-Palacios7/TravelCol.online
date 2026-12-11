/**
 * Beneficios de los planes del directorio, en forma de tabla (dic-2026): cada fila dice qué trae
 * cada plan, con ✓/✗ o un valor ("3 fotos"). Lo usan /para-negocios y el panel del negocio.
 * Solo se listan beneficios que el sistema ya aplica o que el equipo presta a mano (logo, asesor).
 */
export const PLANES_OFERTA = ['gratis', 'destacado', 'premium'] as const;
export type PlanOferta = (typeof PLANES_OFERTA)[number];

type Valor = boolean | readonly [es: string, en: string];
export interface BeneficioPlan {
  es: string;
  en: string;
  gratis: Valor;
  destacado: Valor;
  premium: Valor;
}

export const PLAN_BENEFICIOS: readonly BeneficioPlan[] = [
  { es: 'Fotos en galería', en: 'Gallery photos', gratis: ['3 fotos', '3 photos'], destacado: ['15 fotos', '15 photos'], premium: ['40 fotos', '40 photos'] },
  { es: 'Horario, dirección, teléfono y «Abierto ahora»', en: 'Hours, address, phone and “Open now”', gratis: true, destacado: true, premium: true },
  { es: 'Ubicación en el mapa y botón «Cómo llegar»', en: 'Map location and “Get directions” button', gratis: true, destacado: true, premium: true },
  { es: 'Botón de WhatsApp y llamada directa', en: 'WhatsApp and direct call buttons', gratis: true, destacado: true, premium: true },
  { es: 'Reseñas con fotos y mensajes de viajeros', en: 'Reviews with photos and traveler messages', gratis: true, destacado: true, premium: true },
  { es: 'Tus eventos en la agenda del municipio, sin costo', en: 'Your events in the town calendar, free', gratis: true, destacado: true, premium: true },
  { es: 'Sello Verificado gratis', en: 'Free Verified badge', gratis: true, destacado: true, premium: true },
  { es: 'Comisión por habitaciones vendidas (con RNT)', en: 'Commission on rooms sold (with RNT)', gratis: ['8 %', '8%'], destacado: ['8 %', '8%'], premium: ['8 %', '8%'] },
  { es: 'Comisión por experiencias, eventos y paquetes vendidos', en: 'Commission on experiences, events and packages sold', gratis: ['12 %', '12%'], destacado: ['12 %', '12%'], premium: ['12 %', '12%'] },
  { es: 'Enlace a tu sitio web o red social', en: 'Link to your website or social profile', gratis: false, destacado: true, premium: true },
  { es: 'Antes que el plan Gratis en tu categoría y búsquedas', en: 'Ahead of Free listings in your category and searches', gratis: false, destacado: true, premium: true },
  { es: 'Estadísticas de visitas y clics', en: 'Visit and click stats', gratis: false, destacado: true, premium: true },
  { es: 'Sello en tu ficha y tarjeta', en: 'Badge on your listing and card', gratis: false, destacado: ['«Destacado»', '“Featured”'], premium: ['«Premium»', '“Premium”'] },
  { es: '10 días gratis para probarlo (una vez por negocio)', en: '10 days free to try it (once per business)', gratis: false, destacado: true, premium: true },
  { es: '1 mes de regalo con tu primer pago', en: '1 free month with your first payment', gratis: false, destacado: true, premium: true },
  { es: 'Primer lugar, por encima de todos los planes', en: 'Top spot, above every other plan', gratis: false, destacado: false, premium: true },
  { es: 'Vitrina en el inicio y en la guía de tu municipio', en: 'Showcase on the home page and your town guide', gratis: false, destacado: false, premium: true },
  { es: 'Tu logo en la ficha y la tarjeta (te lo diseñamos si no tienes)', en: 'Your logo on your page and card (we design it if you don’t have one)', gratis: false, destacado: false, premium: true },
  { es: 'Negocio físico y digital con el mismo plan: tu local y tu tienda en línea en una sola ficha', en: 'Physical and online business on the same plan: your shop and your online store in one listing', gratis: false, destacado: false, premium: true },
  { es: 'Verificación de documentos en 24 horas hábiles', en: 'Document verification within 24 business hours', gratis: false, destacado: false, premium: true },
  { es: 'Asesor dedicado y soporte preferente por WhatsApp', en: 'Dedicated advisor and priority WhatsApp support', gratis: false, destacado: false, premium: true },
];
