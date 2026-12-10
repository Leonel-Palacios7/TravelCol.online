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
import { seedDemoActivity } from './seed-demo-activity';
import { seedDemoEventos } from './seed-eventos';
import { LEGAL_PUBLISHED_AT, LEGAL_VERSION, legalDocs } from './legal-docs';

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
  { slug: 'cafe-y-panela', name: 'Café, panela y agroturismo', description: 'Fincas cafeteras, trapiches y cosecha con familias campesinas.', icon: 'coffee', sortOrder: 6 },
  { slug: 'rios-y-pozos', name: 'Ríos, pozos y balnearios', description: 'Pozos naturales, quebradas y balnearios de agua fresca.', icon: 'droplets', sortOrder: 7 },
  { slug: 'parapente-y-vuelo', name: 'Parapente y deportes aéreos', description: 'Vuelos en parapente biplaza y miradores desde el aire.', icon: 'wind', sortOrder: 8 },
  { slug: 'cicloturismo', name: 'Cicloturismo y ciclomontañismo', description: 'Rutas en bicicleta por veredas, caminos reales y montaña.', icon: 'bike', sortOrder: 9 },
  { slug: 'historia-y-patrimonio', name: 'Historia y patrimonio', description: 'Caminos reales, petroglifos panches y arquitectura colonial.', icon: 'landmark', sortOrder: 10 },
  { slug: 'bienestar-y-relajacion', name: 'Bienestar y relajación', description: 'Yoga, masajes, baños de bosque y retiros de descanso.', icon: 'leaf', sortOrder: 11 },
  { slug: 'talleres-y-artesanias', name: 'Talleres y artesanías', description: 'Cocina tradicional, cestería, cerámica y oficios locales.', icon: 'palette', sortOrder: 12 },
  { slug: 'noches-de-estrellas', name: 'Noches de estrellas', description: 'Astroturismo, fogatas y caminatas nocturnas.', icon: 'moon', sortOrder: 13 },
  { slug: 'planes-en-familia', name: 'Planes en familia', description: 'Actividades seguras para ir con niñas, niños y abuelos.', icon: 'users', sortOrder: 14 },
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
  { slug: 'otros-negocios', name: 'Otros negocios', description: 'Papelerías, peluquerías, misceláneas y todo comercio local.', icon: 'shop', sortOrder: 10 },
];

/** Planes: Gratis (sin cuotas), Destacado (recomendado) y Premium. Precios de REFERENCIA en COP/mes. */
const subscriptionPlans = [
  {
    slug: 'gratis', name: 'Gratis', priceCop: 0, sortOrder: 1, isFeatured: false,
    description: 'Para que todo negocio de la región exista en internet, sin pagar nada.',
    features: ['Ficha completa: dirección, horario y teléfono', 'Ubicación en el mapa y botón «Cómo llegar»', 'Botones directos de WhatsApp y llamada', 'Fotos profesionales de tu categoría en la ficha', 'Reseñas de clientes y mensajes de viajeros', 'Sello «Verificado» gratis (RUT, Cámara de Comercio o RNT)', 'Tus eventos en la agenda de TravelCol, sin costo', 'Reservas en línea con pago Wompi para hospedajes con RNT', 'Panel con las cifras de tu negocio'],
  },
  {
    slug: 'destacado', name: 'Destacado', priceCop: 29_900, sortOrder: 2, isFeatured: true,
    description: 'Aparece antes que los demás y convierte más visitas en clientes.',
    features: ['Todo lo del plan Gratis', 'Aparece antes que el plan Gratis en tu categoría, búsquedas y mapa', 'Sello «Destacado» en tu ficha y en tu tarjeta', 'Enlace a tu sitio web o red social en tu ficha', 'Soporte por WhatsApp en horario laboral', '1 mes de regalo en tu primer pago', 'Paga 12 meses y recibe 3 de regalo', 'Sin permanencia: cambias o cancelas cuando quieras'],
  },
  {
    slug: 'premium', name: 'Premium', priceCop: 69_900, sortOrder: 3, isFeatured: true,
    description: 'Todo incluido: siempre primero y con un equipo que trabaja tu marca.',
    features: ['Todo lo del plan Destacado', 'Siempre primero: por encima de todos los demás planes', 'Diseño de tu logo si aún no tienes', 'Sesión de fotos profesional de tu negocio una vez al año', 'Prioridad para que tus eventos salgan destacados en la agenda', 'Prioridad en campañas del destino y redes de TravelCol', 'Asesor dedicado y reporte mensual de mensajes, reseñas y reservas', 'Soporte preferente: respuesta en menos de 4 horas hábiles'],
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
  /** Descuento de DEMOSTRACIÓN: porcentaje y días de vigencia (null = sin fecha de cierre). */
  discount?: { percent: number; days: number | null };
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
    slug: 'demo-cosecha-de-cafe-sasaima',
    title: 'Cosecha y tostión de café en Sasaima',
    summary: 'Recoge café con una familia campesina, aprende a tostarlo y prepara tu propia taza en método filtrado.',
    description:
      'Pasa una mañana en una finca cafetera de Sasaima. Recorres el cafetal con la familia anfitriona, recoges los granos maduros, ves el despulpado y el secado, tuestas una pequeña cantidad en tiesto y preparas tu taza en método filtrado. Terminas con una muestra de café para llevar.' +
      DEMO_NOTE,
    category: 'cafe-y-panela',
    priceCop: 95_000,
    durationMinutes: 240,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de Sasaima',
    includes: ['Recorrido por el cafetal', 'Taller de tostión y preparación', '250 g de café para llevar', 'Refrigerio campesino'],
    excludes: ['Transporte hasta la finca'],
    requirements: ['Botas o tenis con buen agarre', 'Gorra y bloqueador'],
    policy: 'FLEXIBLE',
    minAge: 8,
    destination: 'sasaima',
    photo: { url: 'https://images.unsplash.com/photo-1781900589073-d3bbf312d713?auto=format&fit=crop&w=1600&q=75', alt: 'Granos de café rojos y verdes en la rama', credit: 'Foto: Diego Castañeda en Unsplash' },
    hour: 8,
    capacity: 12,
    discount: { percent: 20, days: 14 },
  },
  {
    slug: 'demo-pozos-naturales-quebrada-villeta',
    title: 'Ruta de pozos naturales por la quebrada',
    summary: 'Caminata suave entre pozos de agua fresca para nadar, con guía local y almuerzo típico.',
    description:
      'Caminas con un guía de la vereda por el cauce de una quebrada de Villeta, parando en tres pozos naturales para bañarte. El guía explica la flora del bosque seco tropical y las normas para cuidar el agua. Terminas con un almuerzo típico en una casa campesina.' +
      DEMO_NOTE,
    category: 'rios-y-pozos',
    priceCop: 70_000,
    durationMinutes: 300,
    maxPerBooking: 12,
    meetingPoint: 'Parque principal de Villeta',
    includes: ['Guía local', 'Almuerzo típico', 'Seguro de asistencia'],
    excludes: ['Transporte desde Bogotá'],
    requirements: ['Saber nadar o usar chaleco', 'Vestido de baño y toalla', 'Calzado que se pueda mojar'],
    policy: 'MODERATE',
    minAge: 10,
    photo: { url: 'https://images.unsplash.com/photo-1669694841884-95d35a6bc287?auto=format&fit=crop&w=1600&q=75', alt: 'Cascada en una zona tropical', credit: 'Foto: tatonomusic en Unsplash' },
    hour: 9,
    capacity: 16,
    discount: { percent: 15, days: null },
  },
  {
    slug: 'demo-parapente-biplaza-la-vega',
    title: 'Vuelo en parapente biplaza sobre La Vega',
    summary: 'Vuela con piloto certificado sobre el valle de La Vega y ve la laguna y las montañas desde el aire.',
    description:
      'Despegas con un piloto certificado desde un mirador sobre La Vega y vuelas en parapente biplaza entre 15 y 20 minutos, según el viento. Antes del vuelo recibes la charla de seguridad y el equipo completo. Incluye fotos y video del vuelo.' +
      DEMO_NOTE,
    category: 'parapente-y-vuelo',
    priceCop: 230_000,
    durationMinutes: 120,
    maxPerBooking: 4,
    meetingPoint: 'Parque principal de La Vega',
    includes: ['Piloto certificado', 'Equipo y casco', 'Seguro de vuelo', 'Fotos y video'],
    excludes: ['Transporte al despegue', 'Alimentación'],
    requirements: ['Peso entre 25 y 110 kg', 'Zapatos cerrados', 'No volar con embarazo ni problemas cardiacos'],
    policy: 'MODERATE',
    minAge: 7,
    destination: 'la-vega',
    photo: { url: 'https://images.unsplash.com/photo-1471247511763-88a722fc9919?auto=format&fit=crop&w=1600&q=75', alt: 'Parapentista volando cerca de una montaña', credit: 'Foto: Tomas Sobek en Unsplash' },
    hour: 10,
    capacity: 6,
    discount: { percent: 10, days: 21 },
  },
  {
    slug: 'demo-ruta-en-bici-camino-real',
    title: 'Ruta en bicicleta por el Camino Real',
    summary: 'Ciclomontañismo de nivel intermedio por veredas y tramos del antiguo Camino Real de Villeta.',
    description:
      'Recorres unos 30 km en bicicleta de montaña por veredas, trapiches y tramos empedrados del Camino Real. El guía ajusta el ritmo al grupo y lleva herramienta y botiquín. Hay parada para hidratarse con aguapanela con limón.' +
      DEMO_NOTE,
    category: 'cicloturismo',
    priceCop: 120_000,
    durationMinutes: 300,
    maxPerBooking: 8,
    meetingPoint: 'Parque principal de Villeta',
    includes: ['Guía en bicicleta', 'Bicicleta y casco', 'Hidratación y refrigerio'],
    excludes: ['Almuerzo'],
    requirements: ['Experiencia básica en bicicleta de montaña', 'Ropa deportiva'],
    policy: 'MODERATE',
    minAge: 14,
    photo: { url: 'https://images.unsplash.com/photo-1532443603613-61fa154742cd?auto=format&fit=crop&w=1600&q=75', alt: 'Montañas cubiertas de niebla con palmas altas en un valle verde', credit: 'Foto: Fernanda Fierro en Unsplash' },
    hour: 7,
    capacity: 10,
  },
  {
    slug: 'demo-patrimonio-colonial-villeta',
    title: 'Villeta colonial: iglesia, Camino Real y casonas',
    summary: 'Recorrido urbano por la historia de Villeta: el paso del Camino Real, sus casonas y su tradición panelera.',
    description:
      'Caminata urbana de dos horas con un guía local que cuenta la historia de Villeta desde el Camino Real que unía Santafé con el río Magdalena hasta la fiesta del Reinado Nacional de la Panela. Visitas el parque, la iglesia y casonas tradicionales.' +
      DEMO_NOTE,
    category: 'historia-y-patrimonio',
    priceCop: 35_000,
    durationMinutes: 120,
    maxPerBooking: 15,
    meetingPoint: 'Iglesia principal de Villeta',
    includes: ['Guía local', 'Degustación de panela'],
    excludes: ['Alimentación'],
    requirements: ['Calzado cómodo', 'Agua'],
    policy: 'FLEXIBLE',
    minAge: null,
    photo: { url: 'https://images.unsplash.com/photo-1534943441045-1009d7cb0bb9?auto=format&fit=crop&w=1600&q=75', alt: 'Calle angosta con casas coloniales y una torre de iglesia', credit: 'Foto: Ricardo Gomez Angel en Unsplash' },
    hour: 16,
    capacity: 20,
  },
  {
    slug: 'demo-yoga-y-bano-de-bosque-sasaima',
    title: 'Yoga al amanecer y baño de bosque',
    summary: 'Clase de yoga para todos los niveles y caminata consciente por el bosque, con desayuno saludable.',
    description:
      'Empiezas el día con una clase de yoga suave en una plataforma frente a las montañas de Sasaima. Luego haces un baño de bosque guiado: una caminata lenta para respirar y escuchar el entorno. Cierras con un desayuno de frutas de la región y café de la finca.' +
      DEMO_NOTE,
    category: 'bienestar-y-relajacion',
    priceCop: 85_000,
    durationMinutes: 210,
    maxPerBooking: 8,
    meetingPoint: 'Parque principal de Sasaima',
    includes: ['Clase de yoga', 'Mat y manta', 'Baño de bosque guiado', 'Desayuno saludable'],
    excludes: ['Transporte'],
    requirements: ['Ropa cómoda', 'Llegar 15 minutos antes'],
    policy: 'FLEXIBLE',
    minAge: 12,
    destination: 'sasaima',
    photo: { url: 'https://images.unsplash.com/photo-1599651317690-b0283c307261?auto=format&fit=crop&w=1600&q=75', alt: 'Árboles y montañas al atardecer', credit: 'Foto: Niels van Altena en Unsplash' },
    hour: 6,
    capacity: 10,
    discount: { percent: 25, days: 10 },
  },
  {
    slug: 'demo-taller-de-cocina-tradicional',
    title: 'Taller de cocina: envueltos, amasijos y aguapanela',
    summary: 'Cocina con una sabedora local recetas tradicionales del Gualivá y llévate el recetario.',
    description:
      'En la cocina de leña de una casa campesina aprendes a preparar envueltos de mazorca, almojábanas y aguapanela con limón. La anfitriona comparte la historia de cada receta y al final comen juntos lo que prepararon.' +
      DEMO_NOTE,
    category: 'talleres-y-artesanias',
    priceCop: 75_000,
    durationMinutes: 180,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de La Vega',
    includes: ['Ingredientes', 'Delantal', 'Almuerzo con lo preparado', 'Recetario digital'],
    excludes: ['Transporte'],
    requirements: ['Avisar alergias alimentarias al reservar'],
    policy: 'FLEXIBLE',
    minAge: 6,
    destination: 'la-vega',
    photo: { url: 'https://images.unsplash.com/photo-1794391805265-6d2e7e7e4828?auto=format&fit=crop&w=1600&q=75', alt: 'Persona cosechando caña de azúcar en un campo', credit: 'Foto: proudlyswazi en Unsplash' },
    hour: 10,
    capacity: 12,
  },
  {
    slug: 'demo-noche-de-estrellas-y-fogata',
    title: 'Noche de estrellas, fogata y relatos',
    summary: 'Observa planetas y constelaciones con telescopio, lejos de las luces del pueblo, junto a una fogata.',
    description:
      'Subes al atardecer a una finca alta de Sasaima, lejos de la contaminación lumínica. Con un guía y un telescopio observas la Luna, planetas visibles y constelaciones de la temporada. Cierras con fogata, chocolate caliente y relatos panches de la región. Se reprograma sin costo si el cielo está cubierto.' +
      DEMO_NOTE,
    category: 'noches-de-estrellas',
    priceCop: 90_000,
    durationMinutes: 180,
    maxPerBooking: 10,
    meetingPoint: 'Parque principal de Sasaima',
    includes: ['Guía de astronomía', 'Telescopio', 'Chocolate con queso', 'Fogata'],
    excludes: ['Transporte a la finca'],
    requirements: ['Chaqueta abrigada', 'Linterna de luz roja (opcional)'],
    policy: 'FLEXIBLE',
    minAge: null,
    destination: 'sasaima',
    photo: { url: 'https://images.unsplash.com/photo-1599651317690-b0283c307261?auto=format&fit=crop&w=1600&q=75', alt: 'Árboles y montañas al atardecer', credit: 'Foto: Niels van Altena en Unsplash' },
    hour: 18,
    capacity: 14,
    discount: { percent: 15, days: 30 },
  },
  {
    slug: 'demo-granja-para-ninos-villeta',
    title: 'Día de granja para niñas y niños',
    summary: 'Alimentar animales, sembrar una planta y montar a caballo con acompañamiento: un plan seguro en familia.',
    description:
      'Un día de campo pensado para familias: los niños alimentan gallinas, conejos y terneros, siembran su propia planta para llevar y dan un paseo corto a caballo con acompañamiento. Los adultos disfrutan de la piscina de la finca y de un almuerzo casero.' +
      DEMO_NOTE,
    category: 'planes-en-familia',
    priceCop: 60_000,
    durationMinutes: 360,
    maxPerBooking: 12,
    meetingPoint: 'Parque principal de Villeta',
    includes: ['Actividades con animales', 'Paseo a caballo acompañado', 'Almuerzo casero', 'Uso de piscina'],
    excludes: ['Transporte'],
    requirements: ['Los menores siempre con un adulto responsable', 'Vestido de baño'],
    policy: 'FLEXIBLE',
    minAge: null,
    photo: { url: 'https://images.unsplash.com/photo-1684226910423-a4eb43a03257?auto=format&fit=crop&w=1600&q=75', alt: 'Casa de campo con piscina rodeada de vegetación', credit: 'Foto: Daniel Pelaez Duque en Unsplash' },
    hour: 9,
    capacity: 25,
    discount: { percent: 30, days: 7 },
  },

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
    discount: { percent: 20, days: 12 },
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
    discount: { percent: 15, days: null },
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
];

async function main() {
  if (isProd && seedDemo && process.env.SEED_ALLOW_DEMO_IN_PRODUCTION !== 'true') {
    throw new Error('SEED_DEMO=true no está permitido en producción');
  }

  // ---- Documentos legales (borradores versionados) ----
  // Cada versión es una fila nueva: los consentimientos ya dados siguen apuntando a la suya.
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
        'Sasaima, en la provincia del Gualivá, está a unos 70 km de Bogotá y a unos 1.600 metros sobre el nivel del mar. Guarda el monolito panche de la vereda El Mojón, uno de los petroglifos más grandes del país, el mirador del Alto de la Cruz y la Laguna de los Lugo. Su campo produce café, frutales y caña.',
    },
    {
      slug: 'la-vega',
      name: 'La Vega',
      department: 'Cundinamarca',
      isPilot: true,
      summary: 'Tierra caliente a una hora de Bogotá: Laguna El Tabacal, Cascadas del Chupal, aventura y piscinas.',
      description:
        'La Vega está a unos 55 km de Bogotá por la Autopista Medellín. Es famosa por la Laguna El Tabacal, sagrada para los panches, las Cascadas del Chupal, los deportes de aventura (canopy, rafting y rappel), el agroturismo con frutas tropicales y café, y sus balnearios y hoteles con piscina.',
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
    const row = await prisma.subscriptionPlan.upsert({ where: { slug: p.slug }, create: p, update: {} });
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
        ...demoDiscount(s, now),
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
    // Descuentos de demostración también en bases ya sembradas (solo si aún no tienen uno).
    if (s.discount && service.discountPercent == null) {
      await prisma.tourismService.update({ where: { id: service.id }, data: demoDiscount(s, now) });
    }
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
  await seedDemoBusinessReviews();
  await seedDemoRooms();
  await seedDemoTrust();
  await seedDemoActivity(prisma, demoPw);
  await seedDemoConsents();
  await seedDemoEventos(prisma);
  console.log('Datos de demostración aplicados. Contraseña de cuentas demo: Demo-TravelCol-2026 (solo desarrollo).');
}

/**
 * Las cuentas demo aceptan la versión vigente de términos y datos (como al registrarse), para que
 * el panel no les pida aceptarla. Idempotente.
 */
async function seedDemoConsents() {
  const docs = await prisma.legalDocumentVersion.findMany({ where: { version: LEGAL_VERSION } });
  const users = await prisma.user.findMany({ where: { email: { endsWith: '@travelcol.local' } }, select: { id: true, role: true } });
  for (const u of users) {
    for (const d of docs) {
      if (d.type === 'CANCELLATION' || (d.type === 'PROVIDER_TERMS' && u.role !== 'PROVIDER')) continue;
      const exists = await prisma.consentRecord.findFirst({ where: { userId: u.id, legalDocumentId: d.id, granted: true }, select: { id: true } });
      if (!exists) await prisma.consentRecord.create({ data: { userId: u.id, legalDocumentId: d.id, purpose: d.type, granted: true } });
    }
  }
}

/** Campos de descuento de una experiencia demo (vigencia contada desde hoy). */
function demoDiscount(s: DemoService, now: Date) {
  if (!s.discount) return {};
  return {
    discountPercent: s.discount.percent,
    discountEndsAt: s.discount.days == null ? null : new Date(now.getTime() + s.discount.days * 86_400_000),
  };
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
        // Hoteles DEMO: RNT verificado para poder probar reservas (Ley 2068 de 2020 lo exige a los reales).
        ...(d.cat === 'hoteles-y-hospedajes' ? { rntVerifiedAt: new Date() } : {}),
        paidThrough: d.state === 'en-revision' || plan.priceCop === 0 ? null : d.state === 'al-dia' ? periodEnd : periodStart,
        suspendedAt: d.state === 'en-mora' ? new Date(now - 3 * DAY) : null,
      },
    });
    // El plan Gratis no genera cuotas.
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
