import type { DestinoEditorial, TipoSitio } from './destinos';

/**
 * Inglés del contenido editorial de cada destino (lib/destinos.ts), en el mismo orden.
 * Los nombres propios de los sitios se conservan; solo se traducen los genéricos.
 */
interface DestinoEn {
  desdeBogota: string;
  clima: string;
  imperdibles: string[];
  sitios: Array<{ nombre?: string; descripcion: string; dato?: string }>;
}

const EN: Record<string, DestinoEn> = {
  villeta: {
    desdeBogota: '2 h from Bogotá',
    clima: 'Warm',
    imperdibles: ['Salto de los Micos and streams', 'Panela mills', 'Farms with pools', 'History of the Camino Real'],
    sitios: [
      { descripcion: 'Mountain area with seven waterfalls amid thick vegetation; the tallest drops about 70 meters.', dato: 'About 15 minutes from the center. Guides leave from the main square.' },
      { descripcion: 'Natural pool on the Villeta River, a classic for riverside picnics and cooling off on hot days.', dato: 'On the road to Bagazal; a 10-minute walk along the old railway.' },
      { descripcion: 'A route that crosses an old bridge and follows the railway to a waterfall with a natural pool for swimming and lunch.', dato: 'About 3 hours on foot or 20 minutes on the railway cart.' },
      { nombre: 'Panela haciendas', descripcion: 'Mills where you see sugarcane turned into panela and taste its varieties. Villeta is the “Sweet City”.' },
      { nombre: 'Main square and Saint Michael the Archangel church', descripcion: 'The heart of town, with the church, the town hall, shade trees and plaza life.' },
      { nombre: 'Camino Real and the old train station', descripcion: 'Traces of the colonial road to the Magdalena River and of the railway that shaped the town’s history.' },
    ],
  },
  sasaima: {
    desdeBogota: '1 h 30 min from Bogotá',
    clima: 'Mild',
    imperdibles: ['Panche monolith of El Mojón', 'Alto de la Cruz lookout', 'Laguna de los Lugo', 'Coffee and fruit farms'],
    sitios: [
      { nombre: 'Panche monolith of El Mojón', descripcion: 'One of the largest petroglyph sites in the country, with more than 400 figures carved by the Panche people.', dato: 'El Mojón area, Taray farm, next to the main road.' },
      { descripcion: 'A one-hectare lagoon near town, for canoeing and fishing.' },
      { descripcion: 'A hill crowned by a cross with a panoramic view of the town and its countryside.' },
      { descripcion: 'A drop of about 30 meters with a clear, warm pool at its base.' },
      { nombre: 'Panche Trail', descripcion: 'A demanding eco-trail combining tunnels, lookouts and waterfalls with the area’s Indigenous history.' },
      { nombre: 'El Bambusal and El Guadual forests', descripcion: 'Dense bamboo and guadua forests, cool and photogenic, ideal for a slow walk.' },
      { descripcion: 'A cave surrounded by local legends; it is said the Indigenous people buried their ancestors there.' },
      { nombre: 'Main square and its ceiba tree', descripcion: 'A plaza with sculptures honoring the countryside, a century-old ceiba and the 1946 church.' },
      { descripcion: 'A climb of about 4 km, a classic for cyclists training from Bogotá.' },
    ],
  },
  'la-vega': {
    desdeBogota: '1 h from Bogotá',
    clima: 'Warm',
    imperdibles: ['El Tabacal lagoon', 'Chupal waterfalls', 'Zip line, rafting and rappelling', 'Farmers’ market'],
    sitios: [
      { nombre: 'El Tabacal lagoon', descripcion: 'A lagoon surrounded by forest, with trails and fresh air; La Vega’s best-known postcard.' },
      { nombre: 'Salto del Tabacal', descripcion: 'A waterfall the regional government highlights as ideal for ecotourism and outdoor recreation.' },
      { nombre: 'Butulú hill', descripcion: 'The highest point in the municipality. The climb is demanding and, on clear days, you can see the Nevado del Ruiz.', dato: 'Start early, with water and good shoes.' },
      { nombre: 'Chupal waterfalls', descripcion: 'Waterfalls amid the vegetation, perfect for a hike with a river swim.' },
      { nombre: 'La Vega nature park', descripcion: 'A conservation and environmental education park for walking, birdwatching and camping.' },
      { nombre: 'Paraíso Andino nature reserve', descripcion: 'A reserve of dense vegetation that protects the region’s flora and fauna.' },
      { nombre: 'Church of Saint John the Baptist', descripcion: 'An 18th-century church valued for its history and architecture.' },
      { nombre: 'Zip line, rafting and rappelling', descripcion: 'Local operators offer adventure sports on nearby rivers and canyons. Always ask for their RNT.' },
    ],
  },
};

export const TIPOS_SITIO_EN: Record<TipoSitio, string> = {
  naturaleza: 'Nature', agua: 'Rivers and waterfalls', historia: 'History', aventura: 'Adventure', cultura: 'Culture', mirador: 'Lookout',
};

/** El contenido editorial del destino en el idioma pedido. */
export function destinoEnIdioma(slug: string, d: DestinoEditorial, idioma: 'es' | 'en'): DestinoEditorial {
  const en = idioma === 'en' ? EN[slug] : undefined;
  if (!en) return d;
  return {
    ...d,
    desdeBogota: en.desdeBogota,
    clima: en.clima,
    imperdibles: en.imperdibles,
    sitios: d.sitios.map((s, i) => ({ ...s, ...(en.sitios[i] ?? {}) })),
  };
}

/**
 * Resumen y descripción de cada municipio en inglés. Los textos en español vienen de la base de datos
 * (los edita la administración); si alguien los cambia, se muestra su versión en español tal cual.
 */
const TEXTOS_EN: Record<string, { es: { summary: string; description: string }; en: { summary: string; description: string } }> = {
  villeta: {
    es: {
      summary: 'Clima cálido a unas dos horas de Bogotá: cascadas, trapiches paneleros y senderos rurales.',
      description: 'Villeta es un municipio de Cundinamarca conocido como la capital panelera del departamento. Su clima cálido, sus quebradas y cascadas, y su tradición rural lo convierten en el destino de partida de TravelCol.online.',
    },
    en: {
      summary: 'Warm weather about two hours from Bogotá: waterfalls, panela mills and rural trails.',
      description: 'Villeta is a town in Cundinamarca known as the department’s panela capital. Its warm climate, streams and waterfalls, and rural traditions make it TravelCol.online’s starting destination.',
    },
  },
  sasaima: {
    es: {
      summary: 'La "primavera cundinamarquesa": petroglifos panches, miradores, lagunas y fincas de café y frutales.',
      description: 'Sasaima, en la provincia del Gualivá, está a 1 h 30 min de Bogotá y a unos 1.600 metros sobre el nivel del mar. Guarda el monolito panche de la vereda El Mojón, uno de los petroglifos más grandes del país, el mirador del Alto de la Cruz y la Laguna de los Lugo. Su campo produce café, frutales y caña.',
    },
    en: {
      summary: 'Cundinamarca’s “eternal spring”: Panche petroglyphs, lookouts, lagoons and coffee and fruit farms.',
      description: 'Sasaima, in the Gualivá province, is 1 h 30 min from Bogotá at about 1,600 meters above sea level. It is home to the Panche monolith of El Mojón, one of the largest petroglyphs in the country, the Alto de la Cruz lookout and the Laguna de los Lugo. Its countryside grows coffee, fruit and sugarcane.',
    },
  },
  'la-vega': {
    es: {
      summary: 'Tierra caliente a una hora de Bogotá: Laguna El Tabacal, Cascadas del Chupal, aventura y piscinas.',
      description: 'La Vega está a una hora de Bogotá por la Autopista Medellín. Es famosa por la Laguna El Tabacal, sagrada para los panches, las Cascadas del Chupal, los deportes de aventura (canopy, rafting y rappel), el agroturismo con frutas tropicales y café, y sus balnearios y hoteles con piscina.',
    },
    en: {
      summary: 'Warm lowlands one hour from Bogotá: El Tabacal lagoon, Chupal waterfalls, adventure and pools.',
      description: 'La Vega is one hour from Bogotá on the Medellín highway. It is known for El Tabacal lagoon, sacred to the Panche people, the Chupal waterfalls, adventure sports (zip-lining, rafting and rappelling), agritourism with tropical fruit and coffee, and its pools and resort hotels.',
    },
  },
};

/** Texto del municipio en el idioma pedido; solo traduce si el español coincide con el original. */
export function textoDestino(slug: string, campo: 'summary' | 'description', valor: string, idioma: 'es' | 'en'): string {
  const t = TEXTOS_EN[slug];
  if (idioma !== 'en' || !t || t.es[campo].trim() !== valor.trim()) return valor;
  return t.en[campo];
}
