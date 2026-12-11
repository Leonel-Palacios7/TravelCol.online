/**
 * Nombres en inglés de las categorías de negocios y de experiencias (las crea TravelCol en la base;
 * el nombre en español viene de la API). Si se agrega una categoría nueva sin traducción, se
 * muestra en español.
 */
const EN: Record<string, string> = {
  // Negocios
  'artesanias-y-recuerdos': 'Crafts and souvenirs',
  'bares-y-gastrobares': 'Bars and gastropubs',
  cafeterias: 'Cafés',
  carnicerias: 'Butchers and grills',
  droguerias: 'Pharmacies',
  'estaciones-de-servicio': 'Gas stations',
  ferreterias: 'Hardware stores',
  'fruterias-y-jugos': 'Fruit and juice bars',
  heladerias: 'Ice cream shops',
  'hoteles-y-hospedajes': 'Hotels and lodging',
  licoreras: 'Liquor stores',
  'mototaxis-y-motocarga': 'Moto taxis and cargo motorbikes',
  taxis: 'Taxi',
  'otros-negocios': 'Other businesses',
  panaderias: 'Bakeries',
  papelerias: 'Stationery and variety stores',
  'peluquerias-y-belleza': 'Hair and beauty',
  restaurantes: 'Restaurants',
  'ropa-y-calzado': 'Clothing and footwear',
  supermercados: 'Supermarkets',
  'talleres-y-montallantas': 'Auto repair and tire shops',
  'tiendas-de-barrio': 'Corner stores',
  transporte: 'Transport and taxis',
  veterinarias: 'Vets and pets',
  // Experiencias
  aventura: 'Adventure',
  'bienestar-y-relax': 'Wellness and relaxation',
  cabalgatas: 'Horseback riding',
  'cafe-y-agroturismo': 'Coffee and agritourism',
  'caminatas-y-tours': 'Hikes and tours',
  'camping-y-glamping': 'Camping and glamping',
  ciclismo: 'Cycling and bike touring',
  'cultura-y-gastronomia': 'Culture and food',
  'fincas-y-turismo-rural': 'Farms and rural tourism',
  'fotografia-y-paisaje': 'Photography and landscapes',
  'naturaleza-y-aves': 'Nature and birds',
  'paquetes-turisticos': 'Tour packages',
  'planes-en-familia': 'Family plans',
  'rios-y-balnearios': 'Rivers, pools and swimming spots',
  'talleres-y-artesanias': 'Workshops and crafts',
  'vuelo-y-alturas': 'Flying and heights',
};

/** Nombre de la categoría en el idioma pedido. */
export function nombreCategoria(c: { slug: string; name: string }, idioma: 'es' | 'en'): string {
  return idioma === 'en' ? (EN[c.slug] ?? c.name) : c.name;
}
