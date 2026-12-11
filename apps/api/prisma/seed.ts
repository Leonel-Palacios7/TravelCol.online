/**
 * Datos iniciales.
 *  - Catálogo base (destino piloto Villeta, categorías) y documentos legales (BORRADORES).
 *  - Cuenta administradora inicial (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD).
 *  - Datos de DEMOSTRACIÓN (SEED_DEMO=true): proveedor, turista y experiencias marcadas isDemo.
 *    No representan proveedores, precios ni reseñas reales. Nunca usar SEED_DEMO en producción.
 * Es idempotente: puede ejecutarse varias veces.
 */
import type { CancellationPolicy } from '../src/generated/prisma/client';
import { createPrismaClient } from '../src/common/prisma-client.factory';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { LEGAL_PUBLISHED_AT, LEGAL_VERSION, legalDocs } from './legal-docs';
import { addDays as addDaysYmd, promoEndInstant, todayInBogota } from '@travelcol/contracts';
import { seedDemoActivity } from './seed-demo-activity';

const prisma = createPrismaClient();
const isProd = process.env.NODE_ENV === 'production';
const seedDemo = process.env.SEED_DEMO === 'true';

async function hash(pw: string) {
  return argon2.hash(pw, { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 });
}

const categories = [
  { slug: 'caminatas-y-tours', name: 'Caminatas y tours', description: 'Senderos, cascadas y recorridos guiados.', icon: 'mountain', sortOrder: 1 },
  { slug: 'aventura', name: 'Aventura', description: 'Experiencias con adrenalina y deportes de naturaleza.', icon: 'waves', sortOrder: 2 },
  { slug: 'cultura-y-gastronomia', name: 'Cultura y gastronomía', description: 'Trapiches, cocina tradicional e historia local.', icon: 'utensils', sortOrder: 3 },
  { slug: 'fincas-y-turismo-rural', name: 'Fincas y turismo rural', description: 'Días de campo y vida en finca.', icon: 'trees', sortOrder: 4 },
  { slug: 'naturaleza-y-aves', name: 'Naturaleza y aves', description: 'Avistamiento de aves y ecoturismo.', icon: 'bird', sortOrder: 5 },
  { slug: 'rios-y-balnearios', name: 'Ríos, pozos y balnearios', description: 'Charcos naturales, quebradas y piscinas para refrescarte.', icon: 'droplets', sortOrder: 6 },
  { slug: 'cafe-y-agroturismo', name: 'Café y agroturismo', description: 'Fincas cafeteras, frutales y la vida del campo cundinamarqués.', icon: 'coffee', sortOrder: 7 },
  { slug: 'cabalgatas', name: 'Cabalgatas', description: 'Recorridos a caballo por caminos reales y veredas.', icon: 'horse', sortOrder: 8 },
  { slug: 'ciclismo', name: 'Ciclismo y cicloturismo', description: 'Rutas en bicicleta de montaña y de ruta por la región.', icon: 'bike', sortOrder: 9 },
  { slug: 'camping-y-glamping', name: 'Camping y glamping', description: 'Noches bajo las estrellas, con carpa o con todas las comodidades.', icon: 'tent', sortOrder: 10 },
  { slug: 'bienestar-y-relax', name: 'Bienestar y relax', description: 'Spa, masajes, yoga y descanso en la naturaleza.', icon: 'leaf', sortOrder: 11 },
  { slug: 'vuelo-y-alturas', name: 'Vuelo y alturas', description: 'Parapente, canopy y miradores para ver el valle desde arriba.', icon: 'wind', sortOrder: 12 },
  { slug: 'talleres-y-artesanias', name: 'Talleres y artesanías', description: 'Aprende un oficio local: cocina, artesanía y tradiciones.', icon: 'palette', sortOrder: 13 },
  { slug: 'planes-en-familia', name: 'Planes en familia', description: 'Actividades seguras y divertidas para niños y adultos.', icon: 'users', sortOrder: 14 },
  { slug: 'fotografia-y-paisaje', name: 'Fotografía y paisaje', description: 'Salidas guiadas a los mejores miradores y atardeceres.', icon: 'camera', sortOrder: 15 },
  { slug: 'paquetes-turisticos', name: 'Paquetes turísticos', description: 'Varios planes en uno: transporte, actividades y comida con un solo pago.', icon: 'package', sortOrder: 16 },
];

/** Categorías del directorio: cualquier negocio local, sin importar su nicho. */
const businessCategories = [
  { slug: 'tiendas-de-barrio', name: 'Tiendas de barrio', description: 'Víveres, abarrotes y lo del día a día, a la vuelta de la esquina.', icon: 'store', sortOrder: 1 },
  { slug: 'droguerias', name: 'Droguerías', description: 'Medicamentos, cuidado personal y domicilios.', icon: 'pill', sortOrder: 2 },
  { slug: 'hoteles-y-hospedajes', name: 'Hoteles y hospedajes', description: 'Hoteles, hostales, fincas y glampings para descansar.', icon: 'bed', sortOrder: 3 },
  { slug: 'licoreras', name: 'Licoreras', description: 'Vinos, licores y bebidas. Venta exclusiva a mayores de edad.', icon: 'wine', adultsOnly: true, sortOrder: 4 },
  { slug: 'panaderias', name: 'Panaderías', description: 'Pan recién horneado, almojábanas, pandeyucas y tortas.', icon: 'croissant', sortOrder: 5 },
  { slug: 'supermercados', name: 'Supermercados', description: 'Mercado completo, frutas, verduras y productos de aseo.', icon: 'cart', sortOrder: 6 },
  { slug: 'restaurantes', name: 'Restaurantes', description: 'Comida típica, corrientazo, asados y cocina de autor.', icon: 'utensils', sortOrder: 7 },
  { slug: 'cafeterias', name: 'Cafeterías', description: 'Café de origen, jugos naturales y algo para picar.', icon: 'coffee', sortOrder: 8 },
  { slug: 'ferreterias', name: 'Ferreterías', description: 'Herramientas, materiales y repuestos para el hogar.', icon: 'wrench', sortOrder: 9 },
  { slug: 'heladerias', name: 'Heladerías', description: 'Helados, paletas, cholados y postres para el calor.', icon: 'icecream', sortOrder: 10 },
  { slug: 'fruterias-y-jugos', name: 'Fruterías y jugos', description: 'Frutas de la región, jugos naturales y ensaladas de fruta.', icon: 'citrus', sortOrder: 11 },
  { slug: 'carnicerias', name: 'Carnicerías y asaderos', description: 'Carnes frescas, embutidos y lo necesario para el asado.', icon: 'beef', sortOrder: 12 },
  { slug: 'artesanias-y-recuerdos', name: 'Artesanías y recuerdos', description: 'Productos hechos en la región, panela, café y souvenirs.', icon: 'gift', sortOrder: 13 },
  { slug: 'bares-y-gastrobares', name: 'Bares y gastrobares', description: 'Música, cócteles y comida para la noche. Solo mayores de edad.', icon: 'beer', adultsOnly: true, sortOrder: 14 },
  { slug: 'peluquerias-y-belleza', name: 'Peluquerías y belleza', description: 'Peluquería, barbería, uñas y estética.', icon: 'scissors', sortOrder: 15 },
  { slug: 'veterinarias', name: 'Veterinarias y mascotas', description: 'Consulta veterinaria, concentrados y accesorios para mascotas.', icon: 'paw', sortOrder: 16 },
  { slug: 'transporte', name: 'Transporte y taxis', description: 'Taxis, transporte intermunicipal, motos y traslados a fincas.', icon: 'car', sortOrder: 17 },
  { slug: 'taxis', name: 'Taxi', description: 'Taxis del municipio: carreras urbanas, a fincas, veredas y la terminal, y servicio por horas.', icon: 'car', sortOrder: 17 },
  { slug: 'mototaxis-y-motocarga', name: 'Mototaxi y motocarguero', description: 'Personas que te llevan en moto o te cargan mercado, trasteos y encargos dentro del municipio y a las veredas.', icon: 'bike', sortOrder: 17 },
  { slug: 'talleres-y-montallantas', name: 'Talleres y montallantas', description: 'Mecánica, montallantas y repuestos para carro y moto.', icon: 'cog', sortOrder: 18 },
  { slug: 'estaciones-de-servicio', name: 'Estaciones de servicio', description: 'Combustible, lavado y tienda de conveniencia.', icon: 'fuel', sortOrder: 19 },
  { slug: 'papelerias', name: 'Papelerías y misceláneas', description: 'Útiles, fotocopias, regalos y todo lo pequeño.', icon: 'pencil', sortOrder: 20 },
  { slug: 'ropa-y-calzado', name: 'Ropa y calzado', description: 'Vestidos de baño, sombreros, ropa fresca y calzado.', icon: 'shirt', sortOrder: 21 },
  { slug: 'otros-negocios', name: 'Otros negocios', description: 'Todo comercio local que no esté en otra categoría.', icon: 'shop', sortOrder: 99 },
];

/**
 * Tres planes (dic-2026, para competir con otros directorios): Gratis, Destacado (recomendado) y Premium.
 * Los beneficios que se muestran en /para-negocios están en PLAN_BENEFICIOS (@travelcol/contracts).
 * Precios de REFERENCIA: la administración los define antes del lanzamiento. El plan Básico anterior
 * queda inactivo (quien lo tiene lo conserva).
 */
const subscriptionPlans = [
  {
    slug: 'gratis', name: 'Gratis', nameEn: 'Free', priceCop: 0, sortOrder: 1, isFeatured: false, maxPhotos: 3, statsEnabled: false, linksEnabled: false, isActive: true,
    description: 'Tu vitrina en el directorio, gratis para siempre: lo esencial para que te encuentren.',
    descriptionEn: 'Your storefront in the directory, free forever: the essentials so people find you.',
    features: ['3 fotos en galería', 'Horario, dirección, teléfono y «Abierto ahora»', 'Mapa y botón «Cómo llegar»', 'Botón de WhatsApp y llamada', 'Reseñas y mensajes de viajeros', 'Eventos en la agenda sin costo', 'Sello Verificado gratis'],
  },
  {
    slug: 'destacado', name: 'Destacado', nameEn: 'Featured', priceCop: 29_900, sortOrder: 2, isFeatured: true, maxPhotos: 15, statsEnabled: true, linksEnabled: true, isActive: true,
    description: 'El recomendado: aparece antes que los gratuitos, con estadísticas y más fotos.',
    descriptionEn: 'Our pick: show up before free listings, with stats and more photos.',
    features: ['Todo lo del plan Gratis', '15 fotos en galería', 'Antes que el plan Gratis en búsquedas', 'Sello «Destacado»', 'Enlace a tu sitio web o red social', 'Estadísticas de visitas y clics', '10 días gratis para probarlo', '1 mes de regalo con tu primer pago'],
  },
  {
    slug: 'premium', name: 'Premium', nameEn: 'Premium', priceCop: 79_900, sortOrder: 3, isFeatured: true, maxPhotos: 40, statsEnabled: true, linksEnabled: true, logoEnabled: true, hybridEnabled: true, isActive: true,
    description: 'Todo incluido: primer lugar, vitrina en el inicio y en tu municipio, logo y asesor.',
    descriptionEn: 'All included: top spot, showcase on the home page and your town, logo and advisor.',
    features: ['Todo lo del plan Destacado', '10 días gratis para probarlo', '40 fotos en galería', 'Primer lugar en tu categoría', 'Vitrina en el inicio y en tu municipio', 'Insignia «Premium»', 'Tu logo en la ficha y la tarjeta (te lo diseñamos si no tienes)', 'Local físico y tienda en línea en un solo plan', 'Verificación en 24 horas hábiles', 'Asesor y soporte preferente por WhatsApp'],
  },
  {
    slug: 'basico', name: 'Básico', nameEn: 'Basic', priceCop: 39_900, sortOrder: 9, isFeatured: false, maxPhotos: 12, statsEnabled: false, linksEnabled: true, isActive: false,
    description: 'Plan anterior: ya no se ofrece. Quien lo tiene lo conserva.',
    descriptionEn: 'Previous plan, no longer offered. Current subscribers keep it.',
    features: ['Ficha con dirección, horario, teléfono y mapa', 'Botones de llamada y WhatsApp'],
  },
];

interface DemoService {
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  priceCop: number;
  durationMinutes: number;
  maxPerBooking: number;
  meetingPoint: string;
  includes: string[];
  excludes: string[];
  requirements: string[];
  policy: CancellationPolicy;
  minAge: number | null;
  /** Destino (slug); por defecto Villeta. */
  destination?: string;
  /** Foto de portada (Unsplash, licencia gratuita). */
  photo: { url: string; alt: string; credit: string };
  hour: number;
  capacity: number;
}

/** Coordenadas aproximadas del parque principal de cada municipio. */
const COORDS: Record<string, { lat: number; lng: number }> = {
  villeta: { lat: 5.0136, lng: -74.4718 },
  sasaima: { lat: 4.965, lng: -74.4347 },
  'la-vega': { lat: 4.9973, lng: -74.3393 },
};

const DEMO_NOTE =
  '\n\n> Experiencia de DEMOSTRACIÓN creada para probar la plataforma. No corresponde a un proveedor real; el precio es ilustrativo y no es una tarifa de mercado.';

const demoServices: DemoService[] = [
  {
    slug: 'demo-caminata-salto-de-los-micos',
    title: 'Caminata guiada al Salto de los Micos',
    summary: 'Sendero entre bosque húmedo y quebradas hasta una de las cascadas más conocidas de Villeta.',
    description:
      'Recorrido a pie por senderos rurales de Villeta hasta el Salto de los Micos. Durante la caminata conocerás la vegetación del bosque húmedo premontano, las quebradas de la zona y la historia del municipio, conocido como la capital panelera de Cundinamarca. Incluye pausas para hidratación y tiempo libre en la cascada.' +
      DEMO_NOTE,
    category: 'caminatas-y-tours',
    priceCop: 65_000,
    durationMinutes: 240,
    maxPerBooking: 8,
    meetingPoint: 'Parque principal de Villeta, frente a la iglesia',
    includes: ['Guía local', 'Hidratación', 'Acompañamiento durante el recorrido'],
    excludes: ['Almuerzo', 'Transporte desde Bogotá'],
    requirements: ['Calzado de suela antideslizante', 'Condición física básica', 'Protector solar y repelente'],
    policy: 'MODERATE',
    minAge: 8,
    photo: { url: 'https://images.unsplash.com/photo-1511936606692-5e0d73f6b638?auto=format&fit=crop&w=1600&q=75', alt: 'Cascada que cae entre la vegetación de un bosque', credit: 'Foto: Nathan Ziemanski en Unsplash' },
    hour: 8,
    capacity: 12,
  },
  {
    slug: 'demo-ruta-del-trapiche-panelero',
    title: 'Ruta del trapiche panelero',
    summary: 'Conoce cómo se elabora la panela, desde la caña hasta el bloque, y prueba melao recién hecho.',
    description:
      'Visita a una finca panelera para conocer el proceso tradicional de molienda de caña, cocción del guarapo y moldeo de la panela. Una experiencia cultural y gastronómica para todas las edades, con degustación de productos derivados.' +
      DEMO_NOTE,
    category: 'cultura-y-gastronomia',
    priceCop: 48_000,
    durationMinutes: 180,
    maxPerBooking: 10,
    meetingPoint: 'Terminal de transporte de Villeta',
    includes: ['Recorrido guiado', 'Degustación de panela y melao', 'Bebida de aguapanela'],
    excludes: ['Transporte a la finca'],
    requirements: ['Ropa cómoda'],
    policy: 'FLEXIBLE',
    minAge: null,
    photo: { url: 'https://images.unsplash.com/photo-1794391805265-6d2e7e7e4828?auto=format&fit=crop&w=1600&q=75', alt: 'Persona cosechando caña de azúcar en un campo', credit: 'Foto: proudlyswazi en Unsplash' },
    hour: 9,
    capacity: 15,
  },
  {
    slug: 'demo-descenso-en-cascada',
    title: 'Descenso en cuerda por cascada',
    summary: 'Aventura de torrentismo con instructores, equipo de seguridad y charla previa.',
    description:
      'Experiencia de descenso controlado en cuerda junto a una caída de agua. Antes de iniciar recibirás una charla de seguridad y práctica en terreno seco. El equipo y la logística corren por cuenta del operador.' +
      DEMO_NOTE,
    category: 'aventura',
    priceCop: 120_000,
    durationMinutes: 210,
    maxPerBooking: 6,
    meetingPoint: 'Punto de encuentro vía a Quebrada Cune (se envía ubicación al confirmar)',
    includes: ['Instructores', 'Arnés, casco y cuerdas', 'Charla de seguridad'],
    excludes: ['Fotografías', 'Alimentación'],
    requirements: ['Mayores de 14 años', 'Saber nadar', 'No apto para embarazadas'],
    policy: 'STRICT',
    minAge: 14,
    photo: { url: 'https://images.unsplash.com/photo-1523952578875-e6bb18b26645?auto=format&fit=crop&w=1600&q=75', alt: 'Persona de pie sobre una roca frente a una cascada', credit: 'Foto: Oliver Sjöström en Unsplash' },
    hour: 10,
    capacity: 8,
  },
  {
    slug: 'demo-dia-de-finca-rural',
    title: 'Día de finca con piscina natural',
    summary: 'Un día de campo con almuerzo típico, caminata corta y baño en pozo natural.',
    description:
      'Pasa un día completo en una finca de clima cálido: recorrido por cultivos, almuerzo típico de la región y tarde de descanso junto a un pozo natural de agua cristalina. Ideal para familias.' +
      DEMO_NOTE,
    category: 'fincas-y-turismo-rural',
    priceCop: 95_000,
    durationMinutes: 420,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de Villeta',
    includes: ['Almuerzo típico', 'Recorrido por la finca', 'Acceso al pozo natural'],
    excludes: ['Bebidas alcohólicas'],
    requirements: ['Traje de baño', 'Toalla'],
    policy: 'MODERATE',
    minAge: null,
    photo: { url: 'https://images.unsplash.com/photo-1684226910423-a4eb43a03257?auto=format&fit=crop&w=1600&q=75', alt: 'Casa de campo con piscina rodeada de vegetación', credit: 'Foto: Daniel Pelaez Duque en Unsplash' },
    hour: 9,
    capacity: 20,
  },
  {
    slug: 'demo-avistamiento-de-aves-al-amanecer',
    title: 'Avistamiento de aves al amanecer',
    summary: 'Salida temprana con binoculares para observar aves de bosque andino y piedemonte.',
    description:
      'Caminata lenta al amanecer para observar e identificar aves de la región con apoyo de un intérprete ambiental. Grupos pequeños para no perturbar la fauna.' +
      DEMO_NOTE,
    category: 'naturaleza-y-aves',
    priceCop: 75_000,
    durationMinutes: 180,
    maxPerBooking: 4,
    meetingPoint: 'Entrada a la vereda Bagazal (se envía ubicación al confirmar)',
    includes: ['Intérprete ambiental', 'Préstamo de binoculares', 'Lista de especies'],
    excludes: ['Desayuno'],
    requirements: ['Ropa de colores neutros', 'Puntualidad: inicia 5:30 a. m.'],
    policy: 'FLEXIBLE',
    minAge: 10,
    photo: { url: 'https://images.unsplash.com/photo-1635604133914-e68aa11e99a5?auto=format&fit=crop&w=1600&q=75', alt: 'Colibrí suspendido en el aire junto a una flor naranja', credit: 'Foto: Dulcey Lima en Unsplash' },
    hour: 5,
    capacity: 6,
  },
  {
    slug: 'demo-recorrido-historico-villeta',
    title: 'Recorrido histórico por Villeta',
    summary: 'Historia del Camino Real, la arquitectura del centro y las tradiciones del pueblo.',
    description:
      'Caminata urbana por el centro de Villeta para conocer su historia como paso del Camino Real entre Bogotá y el río Magdalena, su arquitectura y sus tradiciones, como el Reinado Nacional de la Panela.' +
      DEMO_NOTE,
    category: 'cultura-y-gastronomia',
    priceCop: 35_000,
    durationMinutes: 120,
    maxPerBooking: 12,
    meetingPoint: 'Parque principal de Villeta',
    includes: ['Guía local'],
    excludes: ['Entradas a museos'],
    requirements: ['Calzado cómodo'],
    policy: 'FLEXIBLE',
    minAge: null,
    photo: { url: 'https://images.unsplash.com/photo-1780981730518-126593ec063f?auto=format&fit=crop&w=1600&q=75', alt: 'Calle empinada de un pueblo con casas blancas y tejados rojos', credit: 'Foto: Timothy Cohen en Unsplash' },
    hour: 15,
    capacity: 20,
  },
  {
    slug: 'demo-laguna-el-tabacal',
    title: 'Caminata a la Laguna El Tabacal',
    summary: 'Sendero ecológico entre bosque y miradores hasta la laguna sagrada de los panches, a 7 km de La Vega.',
    description:
      'Recorrido guiado desde el casco urbano de La Vega hasta la Laguna El Tabacal, rodeada de vegetación nativa, senderos ecológicos y miradores naturales. Escucharás las leyendas del pato de oro y la isla flotante, y es un buen plan para fotografía y avistamiento de aves.' +
      DEMO_NOTE,
    category: 'naturaleza-y-aves',
    priceCop: 55_000,
    durationMinutes: 210,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de La Vega',
    includes: ['Guía local', 'Hidratación', 'Entrada a la reserva'],
    excludes: ['Transporte desde Bogotá', 'Almuerzo'],
    requirements: ['Calzado para caminata', 'Repelente y bloqueador solar'],
    policy: 'FLEXIBLE',
    minAge: 6,
    destination: 'la-vega',
    photo: { url: 'https://images.unsplash.com/photo-1562593028-1fe2d15bde36?auto=format&fit=crop&w=1600&q=75', alt: 'Caminante en un sendero entre árboles', credit: 'Foto: Josh Hild en Unsplash' },
    hour: 8,
    capacity: 14,
  },
  {
    slug: 'demo-cascadas-del-chupal',
    title: 'Ruta a las Cascadas del Chupal',
    summary: 'Caminata entre vegetación tropical hasta las cascadas del Chupal, con baño en pozos naturales.',
    description:
      'Una caminata de dificultad media por senderos rurales de La Vega hasta las Cascadas del Chupal. Incluye pausas para hidratarse, baño en pozos naturales cuando las condiciones lo permiten y recomendaciones para cuidar el ecosistema.' +
      DEMO_NOTE,
    category: 'caminatas-y-tours',
    priceCop: 60_000,
    durationMinutes: 240,
    maxPerBooking: 8,
    meetingPoint: 'Parque principal de La Vega',
    includes: ['Guía local', 'Hidratación', 'Seguro de la actividad'],
    excludes: ['Transporte desde Bogotá', 'Almuerzo'],
    requirements: ['Calzado antideslizante', 'Ropa de cambio', 'Condición física básica'],
    policy: 'MODERATE',
    minAge: 10,
    destination: 'la-vega',
    photo: { url: 'https://images.unsplash.com/photo-1669694841884-95d35a6bc287?auto=format&fit=crop&w=1600&q=75', alt: 'Cascada en una zona tropical', credit: 'Foto: tatonomusic en Unsplash' },
    hour: 8,
    capacity: 10,
  },
  {
    slug: 'demo-monolito-panche-sasaima',
    title: 'Ruta del monolito panche y el Alto de la Cruz',
    summary: 'Conoce uno de los petroglifos más grandes del país y sube al mirador que domina el valle de Sasaima.',
    description:
      'Recorrido cultural por Sasaima, la "primavera cundinamarquesa": visita al monolito panche de la vereda El Mojón, con más de 400 figuras talladas junto a la quebrada Talauta, y caminata al mirador del Alto de la Cruz. Cierre en la Laguna de los Lugo, rodeada de árboles frutales.' +
      DEMO_NOTE,
    category: 'cultura-y-gastronomia',
    priceCop: 50_000,
    durationMinutes: 240,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de Sasaima',
    includes: ['Guía local', 'Refrigerio con fruta de la región'],
    excludes: ['Transporte desde Bogotá'],
    requirements: ['Calzado cómodo', 'Gorra y bloqueador solar'],
    policy: 'FLEXIBLE',
    minAge: null,
    destination: 'sasaima',
    photo: { url: 'https://images.unsplash.com/photo-1599651317690-b0283c307261?auto=format&fit=crop&w=1600&q=75', alt: 'Árboles y montañas al atardecer', credit: 'Foto: Niels van Altena en Unsplash' },
    hour: 9,
    capacity: 12,
  },
  {
    slug: 'demo-cafe-y-frutales-sasaima',
    title: 'Día de finca cafetera y frutales en Sasaima',
    summary: 'Recorre cultivos de café y frutales, prepara tu propio café de origen y almuerza comida de campo.',
    description:
      'Experiencia de agroturismo en una finca de Sasaima: recorrido por los cultivos de café, caña y frutales, taller de preparación de café y almuerzo campesino. Ideal para familias que buscan descanso con clima templado.' +
      DEMO_NOTE,
    category: 'fincas-y-turismo-rural',
    priceCop: 85_000,
    durationMinutes: 360,
    maxPerBooking: 12,
    meetingPoint: 'Parque principal de Sasaima',
    includes: ['Recorrido por la finca', 'Taller de café', 'Almuerzo campesino'],
    excludes: ['Transporte a la finca'],
    requirements: ['Ropa cómoda'],
    policy: 'MODERATE',
    minAge: null,
    destination: 'sasaima',
    photo: { url: 'https://images.unsplash.com/photo-1781900589073-d3bbf312d713?auto=format&fit=crop&w=1600&q=75', alt: 'Granos de café rojos y verdes en la rama', credit: 'Foto: Diego Castañeda en Unsplash' },
    hour: 9,
    capacity: 15,
  },
  {
    slug: 'demo-charco-natural-quebrada-cune',
    title: 'Ruta de charcos naturales en la quebrada Cune',
    summary: 'Caminata corta hasta pozos de agua cristalina para nadar y refrescarte en tierra caliente.',
    description:
      'Recorrido suave por la vereda hasta los charcos naturales de la quebrada, con tiempo para nadar y descansar. El guía explica cómo cuidar el agua y la fauna del río. Ideal para un plan de medio día.' +
      DEMO_NOTE,
    category: 'rios-y-balnearios',
    priceCop: 45_000,
    durationMinutes: 180,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de Villeta',
    includes: ['Guía local', 'Hidratación', 'Chaleco salvavidas'],
    excludes: ['Transporte desde Bogotá', 'Almuerzo'],
    requirements: ['Vestido de baño y toalla', 'Saber nadar o usar chaleco'],
    policy: 'FLEXIBLE',
    minAge: 6,
    photo: { url: 'https://images.unsplash.com/photo-1669694841884-95d35a6bc287?auto=format&fit=crop&w=1600&q=75', alt: 'Cascada en una zona tropical', credit: 'Foto: tatonomusic en Unsplash' },
    hour: 10,
    capacity: 14,
  },
  {
    slug: 'demo-cabalgata-camino-real',
    title: 'Cabalgata por el Camino Real',
    summary: 'Recorrido a caballo por caminos de herradura y veredas, con parada en un mirador.',
    description:
      'Cabalgata guiada por tramos del antiguo Camino Real y caminos veredales. Caballos mansos, adaptados para principiantes, y charla previa sobre cómo montar. Termina con aguapanela en una finca.' +
      DEMO_NOTE,
    category: 'cabalgatas',
    priceCop: 85_000,
    durationMinutes: 150,
    maxPerBooking: 6,
    meetingPoint: 'Finca de partida en la vereda (se envía ubicación al confirmar)',
    includes: ['Caballo y aperos', 'Guía baquiano', 'Casco', 'Aguapanela'],
    excludes: ['Transporte a la finca'],
    requirements: ['Pantalón largo y zapato cerrado', 'Peso máximo 100 kg'],
    policy: 'MODERATE',
    minAge: 8,
    photo: { url: 'https://images.unsplash.com/photo-1632714392887-e10072d37709?auto=format&fit=crop&w=1600&q=75', alt: 'Dos personas cruzan un río a caballo', credit: 'Foto: Colin Lloyd en Unsplash' },
    hour: 8,
    capacity: 8,
  },
  {
    slug: 'demo-ruta-mtb-la-vega',
    title: 'Ruta en bicicleta de montaña por La Vega',
    summary: 'Rodada guiada por caminos veredales con descensos técnicos y paisaje de frutales.',
    description:
      'Ruta de nivel intermedio por caminos destapados de La Vega. Incluye revisión de la bicicleta, charla de seguridad y paradas para hidratación y fruta de la región.' +
      DEMO_NOTE,
    category: 'ciclismo',
    priceCop: 95_000,
    durationMinutes: 240,
    maxPerBooking: 6,
    meetingPoint: 'Parque principal de La Vega',
    includes: ['Guía ciclista', 'Fruta e hidratación', 'Kit de despinche'],
    excludes: ['Alquiler de bicicleta', 'Almuerzo'],
    requirements: ['Bicicleta de montaña en buen estado', 'Casco obligatorio', 'Experiencia previa básica'],
    policy: 'MODERATE',
    minAge: 14,
    destination: 'la-vega',
    photo: { url: 'https://images.unsplash.com/photo-1633707167682-9068729bc84c?auto=format&fit=crop&w=1600&q=75', alt: 'Ciclista de montaña en un sendero entre el bosque', credit: 'Foto: Axel Brunst en Unsplash' },
    hour: 7,
    capacity: 10,
  },
  {
    slug: 'demo-noche-de-glamping-sasaima',
    title: 'Noche de glamping con fogata en Sasaima',
    summary: 'Carpa con cama, fogata, cena campesina y cielo estrellado en clima templado.',
    description:
      'Experiencia de una noche en carpa tipo glamping con cama, lencería y luz. Incluye fogata con malvaviscos, cena campesina y desayuno. Perfecto para desconectarte a 1 h 30 min de Bogotá.' +
      DEMO_NOTE,
    category: 'camping-y-glamping',
    priceCop: 260_000,
    durationMinutes: 1080,
    maxPerBooking: 4,
    meetingPoint: 'Finca en la vereda (se envía ubicación al confirmar)',
    includes: ['Carpa glamping con cama', 'Cena y desayuno', 'Fogata'],
    excludes: ['Transporte', 'Bebidas alcohólicas'],
    requirements: ['Ropa abrigada para la noche', 'Linterna'],
    policy: 'STRICT',
    minAge: null,
    destination: 'sasaima',
    photo: { url: 'https://images.unsplash.com/photo-1632367294096-4e77d53c4ae9?auto=format&fit=crop&w=1600&q=75', alt: 'Carpa en un campo con montañas al fondo', credit: 'Foto: Li Yang en Unsplash' },
    hour: 16,
    capacity: 6,
  },
  {
    slug: 'demo-dia-de-spa-en-finca',
    title: 'Día de spa y masaje en finca',
    summary: 'Masaje relajante, piscina y almuerzo saludable rodeado de naturaleza.',
    description:
      'Plan de bienestar de un día: masaje de 60 minutos con terapeuta, acceso a piscina y zonas verdes, y almuerzo saludable. Un descanso real a una hora de Bogotá.' +
      DEMO_NOTE,
    category: 'bienestar-y-relax',
    priceCop: 180_000,
    durationMinutes: 360,
    maxPerBooking: 4,
    meetingPoint: 'Finca en La Vega (se envía ubicación al confirmar)',
    includes: ['Masaje de 60 minutos', 'Piscina', 'Almuerzo saludable'],
    excludes: ['Transporte', 'Tratamientos adicionales'],
    requirements: ['Informar condiciones de salud al reservar'],
    policy: 'MODERATE',
    minAge: 16,
    destination: 'la-vega',
    photo: { url: 'https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?auto=format&fit=crop&w=1600&q=75', alt: 'Persona recibiendo un masaje con piedras calientes', credit: 'Foto: engin akyurt en Unsplash' },
    hour: 10,
    capacity: 6,
  },
  {
    slug: 'demo-parapente-mirador-del-valle',
    title: 'Vuelo en parapente biplaza sobre el valle',
    summary: 'Vuela acompañado por un piloto certificado y mira el valle del Gualivá desde el aire.',
    description:
      'Vuelo biplaza de 15 a 20 minutos con piloto certificado, según las condiciones del viento. Antes del vuelo recibes la charla de seguridad y el equipo completo. Si el clima no permite volar, reprogramamos o reembolsamos el 100 %.' +
      DEMO_NOTE,
    category: 'vuelo-y-alturas',
    priceCop: 230_000,
    durationMinutes: 90,
    maxPerBooking: 3,
    meetingPoint: 'Punto de despegue (se envía ubicación al confirmar)',
    includes: ['Piloto certificado', 'Equipo y casco', 'Seguro de la actividad'],
    excludes: ['Video del vuelo', 'Transporte'],
    requirements: ['Peso entre 30 y 110 kg', 'No apto para embarazadas', 'Firmar consentimiento'],
    policy: 'MODERATE',
    minAge: 12,
    photo: { url: 'https://images.unsplash.com/photo-1471247511763-88a722fc9919?auto=format&fit=crop&w=1600&q=75', alt: 'Parapentista volando cerca de una montaña', credit: 'Foto: Tomas Sobek en Unsplash' },
    hour: 9,
    capacity: 4,
  },
];

async function main() {
  if (isProd && seedDemo && process.env.SEED_ALLOW_DEMO_IN_PRODUCTION !== 'true') {
    throw new Error('SEED_DEMO=true no está permitido en producción');
  }

  // ---- Documentos legales (borradores versionados) ----
  for (const doc of legalDocs) {
    await prisma.legalDocumentVersion.upsert({
      where: { type_version: { type: doc.type, version: LEGAL_VERSION } },
      create: { ...doc, version: LEGAL_VERSION, publishedAt: LEGAL_PUBLISHED_AT },
      update: { title: doc.title, content: doc.content },
    });
  }

  // ---- Destinos (región del Gualivá y vecinos) y categorías ----
  const destinations = [
    {
      slug: 'villeta',
      name: 'Villeta',
      department: 'Cundinamarca',
      isPilot: true,
      summary: 'Clima cálido a unas dos horas de Bogotá: cascadas, trapiches paneleros y senderos rurales.',
      description:
        'Villeta es un municipio de Cundinamarca conocido como la capital panelera del departamento. Su clima cálido, sus quebradas y cascadas, y su tradición rural lo convierten en el destino de partida de TravelCol.online.',
    },
    {
      slug: 'sasaima',
      name: 'Sasaima',
      department: 'Cundinamarca',
      isPilot: true,
      summary: 'La "primavera cundinamarquesa": petroglifos panches, miradores, lagunas y fincas de café y frutales.',
      description:
        'Sasaima, en la provincia del Gualivá, está a 1 h 30 min de Bogotá y a unos 1.600 metros sobre el nivel del mar. Guarda el monolito panche de la vereda El Mojón, uno de los petroglifos más grandes del país, el mirador del Alto de la Cruz y la Laguna de los Lugo. Su campo produce café, frutales y caña.',
    },
    {
      slug: 'la-vega',
      name: 'La Vega',
      department: 'Cundinamarca',
      isPilot: true,
      summary: 'Tierra caliente a una hora de Bogotá: Laguna El Tabacal, Cascadas del Chupal, aventura y piscinas.',
      description:
        'La Vega está a una hora de Bogotá por la Autopista Medellín. Es famosa por la Laguna El Tabacal, sagrada para los panches, las Cascadas del Chupal, los deportes de aventura (canopy, rafting y rappel), el agroturismo con frutas tropicales y café, y sus balnearios y hoteles con piscina.',
    },
  ];
  const destIds = new Map<string, string>();
  for (const d of destinations) {
    const row = await prisma.destination.upsert({ where: { slug: d.slug }, create: d, update: {} });
    destIds.set(d.slug, row.id);
  }
  const villeta = { id: destIds.get('villeta')! };
  const catIds = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.serviceCategory.upsert({ where: { slug: c.slug }, create: c, update: { name: c.name, description: c.description, icon: c.icon, sortOrder: c.sortOrder } });
    catIds.set(c.slug, row.id);
  }

  for (const c of businessCategories) {
    const supportsLodging = c.slug === 'hoteles-y-hospedajes';
    await prisma.businessCategory.upsert({ where: { slug: c.slug }, create: { ...c, supportsLodging }, update: { name: c.name, description: c.description, icon: c.icon, sortOrder: c.sortOrder, adultsOnly: c.adultsOnly ?? false, supportsLodging } });
  }
  const planIds = new Map<string, { id: string; priceCop: number }>();
  for (const p of subscriptionPlans) {
    // update vacío: si la administración ya ajustó los precios, la semilla no los sobrescribe.
    // Precio y nombre los define la administración: la semilla solo actualiza la descripción y beneficios.
    const row = await prisma.subscriptionPlan.upsert({ where: { slug: p.slug }, create: p, update: { description: p.description, features: p.features, nameEn: p.nameEn, descriptionEn: p.descriptionEn, maxPhotos: p.maxPhotos, statsEnabled: p.statsEnabled, linksEnabled: p.linksEnabled, logoEnabled: 'logoEnabled' in p ? p.logoEnabled : false, hybridEnabled: 'hybridEnabled' in p ? p.hybridEnabled : false, isActive: p.isActive, sortOrder: p.sortOrder } });
    planIds.set(p.slug, { id: row.id, priceCop: row.priceCop });
  }

  await prisma.platformSetting.upsert({
    where: { key: 'commission_bps' },
    create: { key: 'commission_bps', value: { bps: Number(process.env.DEFAULT_COMMISSION_BPS ?? 1200) } },
    update: {},
  });

  // ---- Administrador inicial ----
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@travelcol.local').toLowerCase();
  let adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    if (isProd) throw new Error('Define SEED_ADMIN_PASSWORD para crear el administrador inicial');
    adminPassword = seedDemo ? 'Admin-TravelCol-2026' : randomBytes(12).toString('base64url');
  }
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: { email: adminEmail, passwordHash: await hash(adminPassword), fullName: 'Administración TravelCol', role: 'ADMIN', emailVerifiedAt: new Date() },
    });
    console.log(`Administrador creado: ${adminEmail}${process.env.SEED_ADMIN_PASSWORD ? '' : ` / contraseña: ${adminPassword}`}`);
  }

  if (!seedDemo) {
    console.log('Semilla base aplicada (sin datos de demostración).');
    return;
  }

  // ---- DATOS DE DEMOSTRACIÓN ----
  const demoPw = await hash('Demo-TravelCol-2026');
  const support = await prisma.user.upsert({
    where: { email: 'soporte@travelcol.local' },
    create: { email: 'soporte@travelcol.local', passwordHash: demoPw, fullName: 'Soporte (demo)', role: 'SUPPORT', emailVerifiedAt: new Date() },
    update: {},
  });
  void support;
  const providerUser = await prisma.user.upsert({
    where: { email: 'proveedor.demo@travelcol.local' },
    create: { email: 'proveedor.demo@travelcol.local', passwordHash: demoPw, fullName: 'Proveedor Demostración', role: 'PROVIDER', emailVerifiedAt: new Date() },
    update: {},
  });
  await prisma.user.upsert({
    where: { email: 'turista.demo@travelcol.local' },
    create: { email: 'turista.demo@travelcol.local', passwordHash: demoPw, fullName: 'Turista Demostración', role: 'TOURIST', emailVerifiedAt: new Date(), phone: '+573000000000' },
    update: {},
  });
  const provider = await prisma.providerProfile.upsert({
    where: { userId: providerUser.id },
    create: {
      userId: providerUser.id,
      slug: 'experiencias-villeta-demo',
      businessName: 'Experiencias Villeta (DEMO)',
      legalName: 'Proveedor de demostración — no es una empresa real',
      taxId: '000000000-0',
      rntNumber: null,
      contactPhone: '+573000000000',
      description:
        'Perfil de DEMOSTRACIÓN usado para probar la plataforma. No representa a un operador turístico real ni cuenta con RNT. Sus experiencias, precios y cupos son ilustrativos.',
      destinationId: villeta.id,
      status: 'APPROVED',
      isDemo: true,
    },
    update: {},
  });

  const now = new Date();
  for (const s of demoServices) {
    const service = await prisma.tourismService.upsert({
      where: { slug: s.slug },
      create: {
        slug: s.slug,
        providerId: provider.id,
        categoryId: catIds.get(s.category)!,
        destinationId: destIds.get(s.destination ?? 'villeta')!,
        title: s.title,
        summary: s.summary,
        description: s.description,
        priceCop: s.priceCop,
        durationMinutes: s.durationMinutes,
        minParticipants: 1,
        maxParticipantsPerBooking: s.maxPerBooking,
        minAge: s.minAge,
        meetingPoint: s.meetingPoint,
        latitude: COORDS[s.destination ?? 'villeta']!.lat,
        longitude: COORDS[s.destination ?? 'villeta']!.lng,
        includes: s.includes,
        excludes: s.excludes,
        requirements: s.requirements,
        cancellationPolicy: s.policy,
        // Publicado directamente por la semilla (sin moderación) por ser dato de demostración.
        status: 'PUBLISHED',
        isDemo: true,
        publishedAt: now,
        media: {
          create: [{ storageKey: `static:${s.photo.url}`, alt: s.photo.alt, credit: s.photo.credit, mimeType: 'image/jpeg', sortOrder: 0 }],
        },
      },
      update: {},
    });
    // Cupos para los próximos 45 días (hora de Colombia, UTC-5).
    const slots = [];
    for (let d = 1; d <= 45; d++) {
      const day = new Date(now.getTime() + d * 86_400_000);
      const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(day);
      slots.push({ serviceId: service.id, startsAt: new Date(`${ymd}T${String(s.hour).padStart(2, '0')}:00:00-05:00`), capacity: s.capacity });
    }
    await prisma.serviceAvailability.createMany({ data: slots, skipDuplicates: true });
  }
  await seedDemoBusinesses(demoPw, destIds, planIds, new Map(destinations.map((d) => [d.slug, d.name])));
  await seedDemoOnlineBusinesses(destIds, planIds);
  await seedDemoEvents(destIds);
  await seedDemoBusinessReviews();
  await seedDemoRooms();
  await seedDemoMedia();
  await seedDemoTrust();
  await seedDemoPromos();
  await seedDemoActivity(prisma, demoPw);
  // Las cuentas demo se dan por registradas con la versión legal vigente (como un registro real).
  const vigentes = await prisma.legalDocumentVersion.findMany({ where: { version: LEGAL_VERSION, type: { in: ['TERMS', 'PRIVACY', 'PROVIDER_TERMS'] } } });
  for (const doc of vigentes) {
    const sin = await prisma.user.findMany({ where: { email: { endsWith: '@travelcol.local' }, consents: { none: { legalDocumentId: doc.id } } }, select: { id: true } });
    if (sin.length) await prisma.consentRecord.createMany({ data: sin.map((u) => ({ userId: u.id, legalDocumentId: doc.id, purpose: doc.type, granted: true })) });
  }
  console.log('Datos de demostración aplicados. Contraseña de cuentas demo: Demo-TravelCol-2026 (solo desarrollo).');
}

type WeeklyHours = Array<{ day: number; open: string; close: string }>;
const dias = (ds: number[], open: string, close: string): WeeklyHours => ds.map((day) => ({ day, open, close }));
/** Algunos negocios demo sin WhatsApp, para que el filtro "Atiende por WhatsApp" tenga efecto. */
const sinWhatsapp = (cat: string) => cat === 'ferreterias' || cat === 'licoreras';
const todos = (open: string, close: string) => dias([0, 1, 2, 3, 4, 5, 6], open, close);

/** Habitaciones de DEMOSTRACIÓN para los hoteles demo (precios ilustrativos). */
async function seedDemoRooms() {
  const rooms: Record<string, Array<{ name: string; description: string; maxGuests: number; beds: string; units: number; basePriceCop: number; amenities: string[] }>> = {
    'demo-hotel-mirador-del-rio': [
      { name: 'Doble estándar', description: 'Habitación con vista al jardín, aire acondicionado y baño privado con agua caliente.', maxGuests: 2, beds: '1 cama doble', units: 4, basePriceCop: 180_000, amenities: ['wifi', 'aire', 'tv', 'bano-privado', 'agua-caliente', 'desayuno', 'piscina', 'parqueadero'] },
      { name: 'Familiar con balcón', description: 'Amplia, con balcón hacia el río y espacio para toda la familia. Ideal para puentes festivos.', maxGuests: 5, beds: '1 cama doble y 3 sencillas', units: 2, basePriceCop: 320_000, amenities: ['wifi', 'aire', 'tv', 'bano-privado', 'agua-caliente', 'desayuno', 'piscina', 'parqueadero', 'balcon'] },
    ],
    'demo-hotel-hacienda-los-naranjos': [
      { name: 'Habitación de la casona', description: 'En la casa principal de la hacienda, con techos altos, ventilador y corredor con hamacas.', maxGuests: 3, beds: '1 cama doble y 1 sencilla', units: 5, basePriceCop: 210_000, amenities: ['wifi', 'ventilador', 'bano-privado', 'agua-caliente', 'desayuno', 'piscina', 'parqueadero', 'mascotas'] },
    ],
  };
  for (const [slug, list] of Object.entries(rooms)) {
    const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, _count: { select: { rooms: true } } } });
    if (!b || b._count.rooms > 0) continue;
    await prisma.lodgingRoom.createMany({ data: list.map((r, i) => ({ ...r, businessId: b.id, sortOrder: i })) });
  }
}

type Pic = [id: string, alt: string, autor: string];
const unsplash = (id: string) => `static:https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=75`;

/**
 * Fotos de DEMOSTRACIÓN por negocio y por habitación (Unsplash, uso comercial libre). Cada negocio
 * tiene su propia portada: ya no se repite la foto de la categoría. Los dueños reales suben las suyas.
 * También asigna un RNT ficticio a los hoteles demo (sin RNT no se publican hospedajes).
 */
async function seedDemoMedia() {
  const negocios: Record<string, Pic[]> = {
    'demo-hotel-mirador-del-rio': [
      ['photo-1549294413-26f195200c16', 'Piscina rodeada de palmas con asoleadoras de madera', 'Christian Lambert'],
      ['photo-1623718649591-311775a30c43', 'Piscina junto a palmeras en un día soleado', 'Cory Bjork'],
      ['photo-1606046604972-77cc76aee944', 'Parasol blanco junto a la piscina', 'rakabtw_'],
    ],
    'demo-hotel-hacienda-los-naranjos': [
      ['photo-1611688615716-2c907e3e74f8', 'Casa blanca de hacienda junto a un árbol frondoso', 'José Pablo Domínguez'],
      ['photo-1579967742648-bcb8bacfee66', 'Puerta de madera antigua con plantas en el corredor', 'Jonathan Beckman'],
      ['photo-1611688706127-8c7dfdbe7172', 'Casona blanca entre árboles verdes', 'José Pablo Domínguez'],
    ],
    'demo-tienda-dona-rosa': [
      ['photo-1764955307141-056b240923a1', 'Interior de una tienda pequeña con frutas y verduras', 'Bruno BD'],
      ['photo-1542838132-92c53300491e', 'Verduras frescas en canastas', 'nrd'],
    ],
    'demo-tienda-el-cafetal': [
      ['photo-1760776140488-32fcfab4066a', 'Estantes con bebidas y víveres en una tienda', 'Rap Dela Rea'],
      ['photo-1447933601403-0c6688de566e', 'Granos de café tostado', 'Mike Kenneally'],
    ],
    'demo-drogueria-salud-villeta': [
      ['photo-1607619056574-7b8d3ee536b2', 'Cápsulas de medicamento blancas, azules y naranjas', 'Myriam Zilles'],
      ['photo-1631549916768-4119b2e5f926', 'Pastillas sobre una mesa', 'Roberto Sorin'],
    ],
    'demo-drogueria-la-vega': [
      ['photo-1628771065518-0d82f1938462', 'Pastillas de colores saliendo de un frasco naranja', 'Towfiqu barbhuiya'],
      ['photo-1757800945999-ed0fa905d0f5', 'Productos de cuidado personal en estantes', 'Zoshua Colah'],
    ],
    'demo-panaderia-el-trigal': [
      ['photo-1568254183919-78a4f43a2877', 'Panes recién horneados en una vitrina', 'Yeh Xintong'],
      ['photo-1623334044303-241021148842', 'Pan recién horneado sobre una mesa', 'Conor Brown'],
    ],
    'demo-licorera-la-cosecha': [
      ['photo-1577695464142-e3a24f4e88f2', 'Vinos y licores exhibidos en estantes', 'Paolo Bendandi'],
      ['photo-1582819509237-d5b75f20ff7a', 'Botellas de vidrio en un estante de madera', 'Edward Howell'],
    ],
    'demo-supermercado-la-economia': [
      ['photo-1604719312566-8912e9227c6a', 'Pasillo de supermercado con estantes surtidos', 'Franki Chamaki'],
      ['photo-1578916171728-46686eac8d58', 'Pasillo con cereales y lácteos', 'Nathália Rosa'],
    ],
    'demo-cafe-de-la-plaza': [
      ['photo-1542372147193-a7aca54189cd', 'Café con leche y croissant sobre una mesa', 'Rizky Subagja'],
      ['photo-1509042239860-f550ce710b93', 'Taza de café con arte latte', 'Nathan Dumlao'],
    ],
    'demo-restaurante-el-fogon-de-la-laguna': [
      ['photo-1676081986290-ac79c2968c3f', 'Mesa servida con varios platos típicos', 'Israel Caballero'],
      ['photo-1702827495434-629df15aa136', 'Tabla de madera con comida variada para compartir', 'Alfredo Burgos'],
    ],
    'demo-ferreteria-el-tornillo': [
      ['photo-1759200165738-6366977a73c6', 'Pared con herramientas y artículos de ferretería', 'Darien Attridge'],
      ['photo-1765744893064-dce3184289ef', 'Ferretería con estantes llenos de cajas', 'Artem Korolev'],
    ],
  };
  const habitaciones: Record<string, Pic[]> = {
    'demo-hotel-mirador-del-rio|Doble estándar': [
      ['photo-1615529162924-f8605388461d', 'Cama doble con ropa blanca y cabecero de madera', 'Spacejoy'],
      ['photo-1617198998846-56e8a4c6e7b7', 'Cama tendida con sábanas blancas', 'Erik Mclean'],
    ],
    'demo-hotel-mirador-del-rio|Familiar con balcón': [
      ['photo-1677160353599-5899a79ae439', 'Habitación con balcón y vista a las montañas', 'Oleg'],
      ['photo-1733829994889-4a224e674c7b', 'Habitación amplia con puerta al balcón', 'Aleksandr Zaitsev'],
    ],
    'demo-hotel-hacienda-los-naranjos|Habitación de la casona': [
      ['photo-1611892440504-42a792e24d32', 'Habitación con cama de madera y vista al jardín', 'visualsofdana'],
      ['photo-1633836331520-e35c668f1f9d', 'Habitación con plantas y cuadro en la pared', 'Luisa Brimble'],
    ],
  };
  const rnt: Record<string, string> = { 'demo-hotel-mirador-del-rio': '00000001', 'demo-hotel-hacienda-los-naranjos': '00000002' };
  for (const [slug, numero] of Object.entries(rnt)) {
    await prisma.business.updateMany({ where: { slug, rntNumber: null }, data: { rntNumber: numero } });
    // Hoteles DEMO: RNT verificado para poder probar reservas (la Ley 2068 de 2020 lo exige a los reales).
    await prisma.business.updateMany({ where: { slug, rntVerifiedAt: null }, data: { rntVerifiedAt: new Date() } });
  }
  for (const [slug, fotos] of Object.entries(negocios)) {
    const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, _count: { select: { media: true } } } });
    if (!b || b._count.media > 0) continue;
    await prisma.businessMedia.createMany({
      data: fotos.map(([id, alt, autor], i) => ({ businessId: b.id, storageKey: unsplash(id), alt, credit: `Foto: ${autor} en Unsplash`, mimeType: 'image/jpeg', sortOrder: i })),
    });
  }
  for (const [clave, fotos] of Object.entries(habitaciones)) {
    const [slug, nombre] = clave.split('|');
    const r = await prisma.lodgingRoom.findFirst({ where: { name: nombre, business: { slug } }, select: { id: true, _count: { select: { media: true } } } });
    if (!r || r._count.media > 0) continue;
    await prisma.lodgingRoomMedia.createMany({
      data: fotos.map(([id, alt, autor], i) => ({ roomId: r.id, storageKey: unsplash(id), alt, credit: `Foto: ${autor} en Unsplash`, mimeType: 'image/jpeg', sortOrder: i })),
    });
  }
}

/** Ofertas de DEMOSTRACIÓN: se renuevan en cada ejecución para que siempre estén vigentes (21 días). */
async function seedDemoPromos() {
  const endsOn = addDaysYmd(todayInBogota(), 21);
  const promoEndsAt = promoEndInstant(endsOn);
  const servicios: Array<[string, number]> = [
    ['demo-ruta-del-trapiche-panelero', 20],
    ['demo-laguna-el-tabacal', 15],
    ['demo-noche-de-glamping-sasaima', 25],
    ['demo-cabalgata-camino-real', 10],
  ];
  for (const [slug, promoPercent] of servicios) {
    await prisma.tourismService.updateMany({ where: { slug, isDemo: true }, data: { promoPercent, promoEndsAt } });
  }
  const habitaciones: Array<[string, string, number]> = [
    ['demo-hotel-mirador-del-rio', 'Familiar con balcón', 20],
    ['demo-hotel-hacienda-los-naranjos', 'Habitación de la casona', 15],
  ];
  for (const [slug, name, promoPercent] of habitaciones) {
    await prisma.lodgingRoom.updateMany({ where: { name, business: { slug, isDemo: true } }, data: { promoPercent, promoEndsAt } });
  }
}

/** Confianza de DEMOSTRACIÓN: negocios verificados, política de cancelación y una conversación de ejemplo. */
async function seedDemoTrust() {
  const verificados = ['demo-hotel-mirador-del-rio', 'demo-panaderia-el-trigal', 'demo-drogueria-salud-villeta'];
  await prisma.business.updateMany({ where: { slug: { in: verificados }, verifiedAt: null }, data: { verifiedAt: new Date() } });
  await prisma.business.updateMany({ where: { slug: 'demo-hotel-hacienda-los-naranjos' }, data: { lodgingCancellationPolicy: 'FLEXIBLE' } });
  const turista = await prisma.user.findUnique({ where: { email: 'turista.demo@travelcol.local' }, select: { id: true } });
  const b = await prisma.business.findUnique({ where: { slug: 'demo-panaderia-el-trigal' }, select: { id: true, ownerId: true } });
  if (!turista || !b || b.ownerId === turista.id) return;
  const existe = await prisma.businessConversation.findUnique({ where: { businessId_travelerId: { businessId: b.id, travelerId: turista.id } } });
  if (existe) return;
  const t0 = new Date(Date.now() - 26 * 3_600_000);
  const t1 = new Date(t0.getTime() + 35 * 60_000);
  const conv = await prisma.businessConversation.create({
    data: {
      businessId: b.id, travelerId: turista.id, createdAt: t0, firstTravelerMessageAt: t0, firstOwnerReplyAt: t1,
      lastMessageAt: t1, lastMessagePreview: 'Sí señor, a las 6:00 a. m. ya hay almojábanas calientes.', travelerReadAt: t0, ownerReadAt: t1,
    },
  });
  await prisma.businessMessage.createMany({
    data: [
      { conversationId: conv.id, senderId: turista.id, fromOwner: false, body: 'Buenas, ¿a qué hora salen las almojábanas el domingo? (Mensaje de demostración)', createdAt: t0 },
      { conversationId: conv.id, senderId: b.ownerId, fromOwner: true, body: 'Sí señor, a las 6:00 a. m. ya hay almojábanas calientes.', createdAt: t1 },
    ],
  });
}

/** Reseñas de DEMOSTRACIÓN (cuentas demo; no son opiniones de clientes reales). */
async function seedDemoBusinessReviews() {
  const authors = await prisma.user.findMany({ where: { email: { in: ['turista.demo@travelcol.local', 'proveedor.demo@travelcol.local'] } }, select: { id: true, email: true } });
  const turista = authors.find((a) => a.email.startsWith('turista'));
  const proveedor = authors.find((a) => a.email.startsWith('proveedor'));
  if (!turista || !proveedor) return;
  const reviews: Array<{ slug: string; userId: string; rating: number; comment: string; photo?: string }> = [
    { slug: 'demo-panaderia-el-trigal', userId: turista.id, rating: 5, comment: 'Las almojábanas salen calienticas a las 6 de la mañana. Perfecto para desayunar antes de la caminata. (Reseña de demostración)', photo: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=70' },
    { slug: 'demo-panaderia-el-trigal', userId: proveedor.id, rating: 4, comment: 'Buen pan y atención amable. Los domingos se llena, toca llegar temprano. (Reseña de demostración)' },
    { slug: 'demo-hotel-mirador-del-rio', userId: turista.id, rating: 5, comment: 'Piscina limpia, habitaciones frescas y el desayuno muy completo. Volveríamos con la familia. (Reseña de demostración)' },
    { slug: 'demo-drogueria-salud-villeta', userId: turista.id, rating: 4, comment: 'Tenían el repelente y el bloqueador que necesitábamos y el domicilio llegó rápido a la finca. (Reseña de demostración)' },
    { slug: 'demo-restaurante-el-fogon-de-la-laguna', userId: turista.id, rating: 5, comment: 'El sancocho a la leña vale la pena después de subir a la laguna. Porciones generosas. (Reseña de demostración)' },
    { slug: 'demo-supermercado-la-economia', userId: proveedor.id, rating: 3, comment: 'Surtido completo para el asado, aunque a mediodía las filas son largas. (Reseña de demostración)' },
  ];
  const touched = new Set<string>();
  for (const r of reviews) {
    const b = await prisma.business.findUnique({ where: { slug: r.slug }, select: { id: true } });
    if (!b) continue;
    const exists = await prisma.businessReview.findUnique({ where: { businessId_userId: { businessId: b.id, userId: r.userId } } });
    if (exists) continue;
    await prisma.businessReview.create({
      data: {
        businessId: b.id, userId: r.userId, rating: r.rating, comment: r.comment,
        photos: r.photo ? { create: [{ storageKey: `static:${r.photo}`, mimeType: 'image/jpeg' }] } : undefined,
      },
    });
    touched.add(b.id);
  }
  for (const id of touched) {
    const agg = await prisma.businessReview.aggregate({ where: { businessId: id, status: 'PUBLISHED' }, _avg: { rating: true }, _count: true });
    await prisma.business.update({ where: { id }, data: { ratingAvg: (agg._avg.rating ?? 0).toFixed(2), ratingCount: agg._count } });
  }
}

/** Negocios de DEMOSTRACIÓN con distintos estados de suscripción (al día, en mora, en revisión). */
async function seedDemoBusinesses(demoPw: string, destIds: Map<string, string>, planIds: Map<string, { id: string; priceCop: number }>, destNames: Map<string, string>) {
  const owner = await prisma.user.upsert({
    where: { email: 'negocios.demo@travelcol.local' },
    create: { email: 'negocios.demo@travelcol.local', passwordHash: demoPw, fullName: 'Comerciante Demostración', role: 'TOURIST', emailVerifiedAt: new Date(), phone: '+573000000001' },
    update: {},
  });
  const cats = new Map((await prisma.businessCategory.findMany()).map((c) => [c.slug, c.id]));
  const DAY = 86_400_000;
  const now = Date.now();
  const demo: Array<{ slug: string; week: WeeklyHours; dest?: string; name: string; cat: string; plan: string; state: string; neighborhood: string; hours: string; description: string }> = [
    { slug: 'demo-tienda-dona-rosa', week: todos('06:00', '21:00'), name: 'Tienda Doña Rosa (DEMO)', cat: 'tiendas-de-barrio', plan: 'gratis', state: 'al-dia', neighborhood: 'Barrio Centro', hours: 'Lunes a domingo, 6:00 a. m. – 9:00 p. m.', description: 'Tienda de barrio con víveres, gaseosas, huevos frescos, panela de la región y recargas. Fiamos a los vecinos de siempre y llevamos el pedido hasta la puerta.' },
    { slug: 'demo-drogueria-salud-villeta', week: todos('07:00', '22:00'), name: 'Droguería Salud Villeta (DEMO)', cat: 'droguerias', plan: 'destacado', state: 'al-dia', neighborhood: 'Calle Real', hours: 'Todos los días, 7:00 a. m. – 10:00 p. m.', description: 'Medicamentos con y sin fórmula, productos de cuidado personal, bloqueador y repelente para tu paseo. Servicio de domicilio en el casco urbano.' },
    { slug: 'demo-hotel-mirador-del-rio', week: todos('00:00', '23:59'), name: 'Hotel Mirador del Río (DEMO)', cat: 'hoteles-y-hospedajes', plan: 'premium', state: 'al-dia', neighborhood: 'Vía a Bagazal', hours: 'Recepción 24 horas', description: 'Hotel campestre con piscina, zonas verdes y habitaciones con aire acondicionado. Ideal para descansar el fin de semana a dos horas de Bogotá.' },
    { slug: 'demo-panaderia-el-trigal', week: dias([1, 2, 3, 4, 5, 6], '05:30', '20:00'), name: 'Panadería El Trigal (DEMO)', cat: 'panaderias', plan: 'gratis', state: 'al-dia', neighborhood: 'Parque principal', hours: 'Lunes a sábado, 5:30 a. m. – 8:00 p. m.', description: 'Pan francés y aliñado recién salido del horno, almojábanas, pandeyucas, roscones y tortas por encargo. El desayuno perfecto antes de salir a caminar.' },
    { slug: 'demo-licorera-la-cosecha', week: [...dias([4, 0], '10:00', '23:00'), ...dias([5, 6], '10:00', '02:00')], name: 'Licorera La Cosecha (DEMO)', cat: 'licoreras', plan: 'gratis', state: 'al-dia', neighborhood: 'Barrio Santa Lucía', hours: 'Jueves a domingo, 10:00 a. m. – 11:00 p. m.', description: 'Vinos, cervezas artesanales y licores nacionales e importados. Hielo y pasabocas. Venta exclusiva a mayores de 18 años.' },
    { slug: 'demo-supermercado-la-economia', week: todos('07:00', '21:00'), name: 'Supermercado La Economía (DEMO)', cat: 'supermercados', plan: 'destacado', state: 'al-dia', neighborhood: 'Carrera 4', hours: 'Todos los días, 7:00 a. m. – 9:00 p. m.', description: 'Mercado completo para tu estadía en finca: frutas y verduras de la región, carnes, granos, aseo y todo lo del asado.' },
    { slug: 'demo-cafe-de-la-plaza', week: todos('07:00', '19:00'), name: 'Café de la Plaza (DEMO)', cat: 'cafeterias', plan: 'destacado', state: 'en-mora', neighborhood: 'Parque principal', hours: 'Todos los días, 7:00 a. m. – 7:00 p. m.', description: 'Café de origen colombiano, jugos naturales de frutas de la región y postres caseros frente al parque principal.' },
    { slug: 'demo-hotel-hacienda-los-naranjos', week: todos('00:00', '23:59'), dest: 'sasaima', name: 'Hotel Hacienda Los Naranjos (DEMO)', cat: 'hoteles-y-hospedajes', plan: 'destacado', state: 'al-dia', neighborhood: 'Vereda rural', hours: 'Recepción 24 horas', description: 'Casa de hacienda con corredores, piscina y jardines entre cafetales y naranjos. Desayuno con productos de la finca incluido.' },
    { slug: 'demo-tienda-el-cafetal', week: todos('06:00', '21:00'), dest: 'sasaima', name: 'Tienda El Cafetal (DEMO)', cat: 'tiendas-de-barrio', plan: 'gratis', state: 'al-dia', neighborhood: 'Barrio Centro', hours: 'Todos los días, 6:00 a. m. – 9:00 p. m.', description: 'Víveres, café molido de la zona, frutas, panela y lo necesario para tu fin de semana en finca.' },
    { slug: 'demo-restaurante-el-fogon-de-la-laguna', week: dias([5, 6, 0], '08:00', '18:00'), dest: 'la-vega', name: 'Restaurante El Fogón de la Laguna (DEMO)', cat: 'restaurantes', plan: 'premium', state: 'al-dia', neighborhood: 'Vía a la Laguna del Tabacal', hours: 'Viernes a domingo, 8:00 a. m. – 6:00 p. m.', description: 'Sancocho de gallina a la leña, mazorcada, trucha y postres caseros. Parada obligada después de caminar a la laguna.' },
    { slug: 'demo-drogueria-la-vega', week: todos('07:00', '21:00'), dest: 'la-vega', name: 'Droguería Vida y Salud La Vega (DEMO)', cat: 'droguerias', plan: 'gratis', state: 'al-dia', neighborhood: 'Calle principal', hours: 'Todos los días, 7:00 a. m. – 9:00 p. m.', description: 'Medicamentos, primeros auxilios, bloqueador y repelente. Domicilios en el casco urbano y condominios cercanos.' },
    { slug: 'demo-ferreteria-el-tornillo', week: [...dias([1, 2, 3, 4, 5], '07:00', '12:30'), ...dias([1, 2, 3, 4, 5], '14:00', '18:00'), ...dias([6], '07:00', '13:00')], name: 'Ferretería El Tornillo (DEMO)', cat: 'ferreterias', plan: 'gratis', state: 'en-revision', neighborhood: 'Salida a Guaduas', hours: 'Lunes a sábado, 7:00 a. m. – 6:00 p. m.', description: 'Herramientas, materiales de construcción, pinturas, tubería y repuestos para tu casa o finca.' },
    { slug: 'demo-taxi-villeta-express', week: todos('05:00', '23:00'), name: 'Taxi Villeta Express (DEMO)', cat: 'taxis', plan: 'gratis', state: 'al-dia', neighborhood: 'Parque principal', hours: 'Todos los días, 5:00 a. m. – 11:00 p. m.', description: 'Carreras en el casco urbano, a fincas y veredas, y a la terminal. Servicio por horas para recorrer los sitios turísticos. Tarifa acordada antes de salir.' },
    { slug: 'demo-mototaxi-don-jairo', week: todos('05:00', '22:00'), name: 'Mototaxi y motocarga Don Jairo (DEMO)', cat: 'mototaxis-y-motocarga', plan: 'gratis', state: 'al-dia', neighborhood: 'Terminal de transporte', hours: 'Todos los días, 5:00 a. m. – 10:00 p. m.', description: 'Te llevo del pueblo a tu finca o a la vereda y te subo el mercado en el motocarguero. Casco para el pasajero y tarifa acordada antes de salir.' },
  ];
  for (const [i, d] of demo.entries()) {
    const plan = planIds.get(d.plan)!;
    // Ubicación ilustrativa cerca del casco urbano del municipio (no es la dirección real de nadie).
    const base = COORDS[d.dest ?? 'villeta']!;
    const coords = { latitude: +(base.lat + ((i % 5) - 2) * 0.0016).toFixed(6), longitude: +(base.lng + ((i % 4) - 1.5) * 0.0019).toFixed(6) };
    const exists = await prisma.business.findUnique({ where: { slug: d.slug } });
    if (exists) {
      // Bases sembradas antes del horario estructurado: completa horario y ubicación sin tocar lo demás.
      if (exists.weeklyHours === null) await prisma.business.update({ where: { id: exists.id }, data: { weeklyHours: d.week, ...coords, whatsapp: sinWhatsapp(d.cat) ? null : exists.whatsapp } });
      continue;
    }
    const status = d.state === 'al-dia' ? 'ACTIVE' : d.state === 'en-mora' ? 'SUSPENDED' : 'PENDING_REVIEW';
    // Al día: pagó el mes que corre. En mora: su cuota venció hace 3 días sin pago.
    const periodStart = new Date(now - (d.state === 'al-dia' ? 10 : 33) * DAY);
    const periodEnd = new Date(periodStart.getTime() + 30 * DAY);
    const business = await prisma.business.create({
      data: {
        slug: d.slug, name: d.name, ownerId: owner.id, categoryId: cats.get(d.cat)!, destinationId: destIds.get(d.dest ?? 'villeta')!, planId: plan.id,
        description: `${d.description}\n\nNegocio de DEMOSTRACIÓN para probar el directorio: no es un comercio real.`,
        address: `${d.neighborhood}, ${destNames.get(d.dest ?? 'villeta')} (dirección ilustrativa)`, neighborhood: d.neighborhood,
        phone: '+573000000001', whatsapp: sinWhatsapp(d.cat) ? null : '+573000000001', openingHours: d.hours,
        weeklyHours: d.week, ...coords,
        status, isDemo: true,
        paidThrough: d.state === 'en-revision' || plan.priceCop === 0 ? null : d.state === 'al-dia' ? periodEnd : periodStart,
        suspendedAt: d.state === 'en-mora' ? new Date(now - 3 * DAY) : null,
      },
    });
    if (d.state === 'en-revision' || plan.priceCop === 0) continue;
    await prisma.businessInvoice.create({
      data: {
        code: `NG-DEMO${d.slug.slice(5, 8).toUpperCase()}${String(demo.indexOf(d)).padStart(1, '0')}`,
        businessId: business.id, planId: plan.id, amountCop: plan.priceCop,
        periodStart, periodEnd, dueAt: new Date(periodStart.getTime() + 5 * DAY),
        status: d.state === 'al-dia' ? 'PAID' : 'OVERDUE',
        paidAt: d.state === 'al-dia' ? new Date(periodStart.getTime() + DAY) : null,
        paymentMethod: d.state === 'al-dia' ? 'TRANSFERENCIA' : null,
        paymentReference: d.state === 'al-dia' ? 'DEMO-TRANSFERENCIA' : null,
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

/**
 * Negocios en línea de demostración. Los dominios usan el TLD reservado .example (RFC 2606):
 * no existen en internet, así que nadie llega a un sitio ajeno desde la demo.
 */
async function seedDemoOnlineBusinesses(destIds: Map<string, string>, planIds: Map<string, { id: string; priceCop: number }>) {
  const owner = await prisma.user.findUnique({ where: { email: 'negocios.demo@travelcol.local' } });
  if (!owner) return;
  const cats = new Map((await prisma.businessCategory.findMany()).map((c) => [c.slug, c.id]));
  const now = Date.now();
  const DAY = 86_400_000;
  const demo = [
    { slug: 'demo-cafe-sasaima-en-casa', name: 'Café Sasaima en Casa (DEMO)', cat: 'cafeterias', dest: 'sasaima', plan: 'destacado', domain: 'cafe-sasaima.example', coverage: 'NACIONAL' as const, verified: true,
      description: 'Café especial de fincas de Sasaima, tostado cada semana y enviado a todo el país. Suscripción mensual, molido a tu gusto y regalos corporativos.' },
    { slug: 'demo-artesanias-gualiva', name: 'Artesanías del Gualivá (DEMO)', cat: 'artesanias-y-recuerdos', dest: 'villeta', plan: 'gratis', domain: 'artesanias-gualiva.example', coverage: 'NACIONAL' as const, verified: true,
      description: 'Tienda virtual de artesanos de Villeta y la región: tejidos, cerámica, panela en presentaciones de regalo y recuerdos hechos a mano.' },
    { slug: 'demo-mercado-campesino-la-vega', name: 'Mercado Campesino La Vega a Domicilio (DEMO)', cat: 'fruterias-y-jugos', dest: 'la-vega', plan: 'gratis', domain: 'mercadolavega.example', coverage: 'DEPARTAMENTO' as const, verified: false,
      description: 'Pide por la web frutas, verduras y productos de finca de La Vega; los llevamos a tu casa o a tu finca en Cundinamarca.' },
  ];
  for (const d of demo) {
    if (await prisma.business.findUnique({ where: { slug: d.slug } })) continue;
    const plan = planIds.get(d.plan)!;
    const periodStart = new Date(now - 10 * DAY);
    const b = await prisma.business.create({
      data: {
        slug: d.slug, name: d.name, ownerId: owner.id, categoryId: cats.get(d.cat)!, destinationId: destIds.get(d.dest)!, planId: plan.id,
        description: `${d.description}\n\nNegocio de DEMOSTRACIÓN para probar el directorio en línea: no es un comercio real.`,
        address: 'Atención en línea', phone: '+573000000001', whatsapp: '+573000000001',
        website: `https://${d.domain}`, isOnline: true, domain: d.domain, domainToken: `demo-${d.slug}`, onlineCoverage: d.coverage,
        domainVerifiedAt: d.verified ? new Date(now - 5 * DAY) : null,
        status: 'ACTIVE', isDemo: true, paidThrough: plan.priceCop === 0 ? null : new Date(periodStart.getTime() + 30 * DAY),
      },
    });
    if (plan.priceCop === 0) continue;
    await prisma.businessInvoice.create({
      data: {
        code: `NG-DEMOL${demo.indexOf(d)}`, businessId: b.id, planId: plan.id, amountCop: plan.priceCop,
        periodStart, periodEnd: new Date(periodStart.getTime() + 30 * DAY), dueAt: new Date(periodStart.getTime() + 5 * DAY),
        status: 'PAID', paidAt: new Date(periodStart.getTime() + DAY), paymentMethod: 'TRANSFERENCIA', paymentReference: 'DEMO-TRANSFERENCIA',
      },
    });
  }
}

/** Eventos de demostración: fechas relativas a hoy para que siempre haya próximos eventos. */
async function seedDemoEvents(destIds: Map<string, string>) {
  const owner = await prisma.user.findUnique({ where: { email: 'negocios.demo@travelcol.local' } });
  if (!owner) return;
  const DAY = 86_400_000;
  const dia = (n: number, hora: number) => {
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(Date.now() + n * DAY));
    return new Date(`${ymd}T${String(hora).padStart(2, '0')}:00:00-05:00`);
  };
  const demo = [
    { slug: 'demo-noche-de-velas-villeta', title: 'Noche de faroles en el parque de Villeta (DEMO)', category: 'FIESTA' as const, dest: 'villeta', venue: 'Parque principal de Villeta', lat: 5.01129, lng: -74.47018,
      start: dia(3, 18), end: dia(3, 23), price: 'Entrada libre', description: 'Faroles, música de cuerda y venta de amasijos y panela alrededor del parque. Evento de demostración.' },
    { slug: 'demo-concierto-tunas-la-vega', title: 'Serenata de tunas en La Vega (DEMO)', category: 'CONCIERTO' as const, dest: 'la-vega', venue: 'Parque principal de La Vega', lat: null, lng: null,
      start: dia(9, 19), end: dia(9, 22), price: 'Entrada libre', description: 'Tunas estudiantiles recorren el parque con boleros y música colombiana. Evento de demostración.' },
    { slug: 'demo-feria-campesina-sasaima', title: 'Feria campesina y del café de Sasaima (DEMO)', category: 'FERIA' as const, dest: 'sasaima', venue: 'Plaza de mercado de Sasaima', lat: null, lng: null,
      start: dia(16, 8), end: dia(17, 16), price: 'Entrada libre', description: 'Productores de café, frutas y lácteos de las veredas venden directo. Catas de café y almuerzo campesino. Evento de demostración.' },
    { slug: 'demo-recorrido-nocturno-villeta', title: 'Recorrido histórico nocturno con entradas (DEMO)', category: 'CULTURA' as const, dest: 'villeta', venue: 'Iglesia de Villeta', lat: null, lng: null,
      start: dia(6, 18), end: dia(6, 21), price: null, ticket: 'demo-recorrido-historico-villeta', description: 'Recorrido guiado por el centro histórico con entradas en línea: muestra cómo un evento pago usa una experiencia publicada. Evento de demostración.' },
  ];
  for (const e of demo) {
    const destinationId = destIds.get(e.dest);
    if (!destinationId || (await prisma.event.findUnique({ where: { slug: e.slug } }))) continue;
    const ticket = 'ticket' in e && e.ticket ? await prisma.tourismService.findUnique({ where: { slug: e.ticket }, select: { id: true } }) : null;
    await prisma.event.create({
      data: {
        slug: e.slug, title: e.title, description: e.description, category: e.category, destinationId, venue: e.venue,
        lat: e.lat, lng: e.lng, startsAt: e.start, endsAt: e.end, priceText: e.price,
        organizerName: 'Organizador de demostración', organizerWhatsapp: '3001234567', status: 'PUBLISHED', isDemo: true,
        submittedById: owner.id, reviewedAt: new Date(), ticketServiceId: ticket?.id ?? null,
      },
    });
  }
}
