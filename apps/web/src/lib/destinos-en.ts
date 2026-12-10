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
