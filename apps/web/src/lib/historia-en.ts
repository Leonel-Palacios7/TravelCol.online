/**
 * Versión en inglés de la historia de cada municipio (lib/historia.ts). Mismo orden que el original:
 * si cambias un hito, una fiesta o un dato curioso allá, actualiza aquí la misma posición.
 */
interface HistoriaEn {
  apodo: string;
  fundacion: string;
  pueblo: string;
  relato: string[];
  linea: Array<{ fecha?: string; titulo: string; texto: string }>;
  curiosos: string[];
  fiestas: Array<{ nombre: string; descripcion: string }>;
}

export const HISTORIAS_EN: Record<string, HistoriaEn> = {
  villeta: {
    apodo: 'Colombia’s Sweet City',
    fundacion: 'September 29, 1551',
    pueblo: 'Chapaimas, of the Panche nation',
    relato: [
      'Before the Spanish arrived, the Villeta river valley was home to the Chapaimas, a Panche group that chroniclers described as feared warriors. An Indigenous trail ran through here, linking the high plateau with the Magdalena River.',
      'Villeta was born as a resting stop on that route. Around 1548 the Royal Audiencia ordered a road opened between the Magdalena and Santafé, and in 1551 the founding of the Villa de San Miguel is credited to Alonso de Olalla and Hernando de Alcocer. Its name, “little town”, recalls that the settlement did not meet the requirements of the Laws of the Indies to be a full villa.',
      'With sugarcane arriving in the early years, panela mills became the heart of its economy. The region’s first water-powered mill ran here in 1840, and every January Villeta now celebrates the National Panela Pageant, the festival that made it known as the Sweet City.',
    ],
    linea: [
      { fecha: 'Before 1540', titulo: 'Panche land', texto: 'The Chapaimas, of the Panche nation, live in the Villeta river valley and travel the trail that centuries later would become the Camino Real to Honda.' },
      { titulo: 'Founding of the Villa de San Miguel', texto: 'It began as a resting stop on the road between the Magdalena River and Santafé. On September 29 its founding is credited to Alonso de Olalla and Hernando de Alcocer; Saint Michael the Archangel becomes its patron, and sugarcane and the first mills soon follow.' },
      { titulo: 'First water-powered mill', texto: 'At the Cune estate, Timoteo Román installs the region’s first water-driven sugar mill. Panela becomes the engine of the local economy.' },
      { titulo: 'Executive capital of Colombia', texto: 'President Manuel Antonio Sanclemente governs the country from Villeta until he is deposed on July 31, 1900.' },
      { titulo: 'The National Panela Pageant is born', texto: 'The Tourism Festival and National Panela Pageant begins, the celebration that gives Villeta the name Sweet City.' },
      { fecha: 'Today', titulo: 'A tourist destination in Cundinamarca', texto: 'About two hours from Bogotá, Villeta blends its panela tradition, waterfalls such as the Salto de los Micos and a pageant that still draws the whole country every January.' },
    ],
    curiosos: [
      'It was Colombia’s executive capital from 1898 to 1900: President Sanclemente governed from here.',
      'Its name means “little town”.',
      'The Salto de los Micos is a set of seven waterfalls about a 15-minute walk from the center.',
      'An Andean geological formation, the Villeta Group, is named after the town.',
      'The painter Epifanio Garay died at his home in Villeta in 1903.',
      'The Dulce and Bituima rivers meet just before the town to form the Villeta River.',
    ],
    fiestas: [
      { nombre: 'Tourism Festival and National Panela Pageant', descripcion: 'The Sweet City’s big celebration: parades, concerts and the pageant. It is held in January; in 2026 it ran from the 22nd to the 25th.' },
      { nombre: 'Departmental Band Festival', descripcion: 'Bands from all over Cundinamarca gather every August; it has passed 49 editions.' },
      { nombre: 'Founding of Villeta and Saint Michael the Archangel’s Day', descripcion: 'Anniversary of the 1551 founding and the patron saint’s feast.' },
    ],
  },
  sasaima: {
    apodo: 'The garden of delights',
    fundacion: 'June 3, 1605',
    pueblo: 'Sasaimeros, of the Panche nation, under the cacique Cacaima',
    relato: [
      'Sasaima bears the name of its Indigenous lord. The Sasaimeros, of the Panche nation, followed the cacique Cacaima, and the most accepted explanation is that the town’s name is a transformation of his. Another reading links it to the word “aima”, “someone’s land”, also heard in Anolaima, Anapoima and Nocaima.',
      'In early 1541 Hernán Pérez de Quesada arrived, burned Cacaima’s settlement, and the cacique took refuge near the Gualivá River. In 1550 Friar Fernando de Montoya baptized him Francisco Toto. On June 3, 1605, the judge Alonso Vásquez de Cisneros ordered the founding of the New Town of Sasaima.',
      'Since 1770 the town has been devoted to Saint Nicholas of Tolentino. Today it lives on coffee, fruit, poultry and farm tourism, with caves, petroglyphs and royal roads that keep its Panche past alive.',
    ],
    linea: [
      { fecha: 'Before 1541', titulo: 'The domain of Cacaima', texto: 'The Sasaimeros, of the Panche nation, live in the hills of the Gualivá under the cacique Cacaima, who gives the town its name.' },
      { titulo: 'The conquistadors arrive', texto: 'Hernán Pérez de Quesada burns Cacaima’s settlement, in today’s El Mojón area. In 1550 Friar Fernando de Montoya baptizes the cacique as Francisco Toto.' },
      { titulo: 'Founding of the New Town of Sasaima', texto: 'On June 3, by order of the Royal Audiencia, the judge Alonso Vásquez de Cisneros decrees the founding. The Santa Bárbara chapel is built that same year.' },
      { titulo: 'Parish of Saint Nicholas of Tolentino', texto: 'Sasaima becomes a parish devoted to Saint Nicholas of Tolentino, whose image had arrived in 1756.' },
      { titulo: 'Today’s church', texto: 'The main church is built, inspired by the old Santa Bárbara chapel.' },
      { fecha: 'Today', titulo: 'Coffee, fruit and farm tourism', texto: 'Sasaima lives on coffee, fruit, poultry and farm tourism, with caves, petroglyphs and royal roads that keep its Panche past alive.' },
    ],
    curiosos: [
      'Its name honors the cacique Cacaima, who resisted the Spanish; a monument remembers him.',
      'The Santa Bárbara chapel dates from 1605, the same year the town was founded.',
      'It has caves with petroglyphs, such as the Cueva del Indio and the Cueva de los Murciélagos.',
      'The old royal roads to Villeta and Honda cross its territory.',
      'Las Caicas, on the Namay River, and the Pozo Azul, on the Dulce River, are its best-known natural pools.',
      'El Tiempo called it “the garden of delights” for its farms, flowers and fruit trees.',
    ],
    fiestas: [
      { nombre: 'Founding of Sasaima', descripcion: 'Anniversary of the 1605 founding decree.' },
      { nombre: 'Feast of Saint Nicholas of Tolentino', descripcion: 'The patron saint’s feast, with a procession and activities in the main square.' },
    ],
  },
  'la-vega': {
    apodo: 'San Juan de La Vega',
    fundacion: 'June 12, 1605',
    pueblo: 'Doymas and Bulucaymas, clans of the Panche nation',
    relato: [
      'The valley where several streams meet was home to the Doymas and Bulucaymas, Panche clans. El Tabacal lagoon, about 10 kilometers from town, keeps legends from that time: gold offerings, ritual dances and the origin of the lotus that floats on its waters.',
      'On June 12, 1605, the judge Alonso Vásquez de Cisneros founded the town, first called Chambata and soon recorded as San Juan de la Vega. “Vega” comes from a very old word for low, fertile land watered by a river, and “San Juan” from the apostle to whom the town was devoted.',
      'It became a parish in 1777. Today, an hour from Bogotá, La Vega lives on coffee, fruit and tourism for rest and adventure: pools, paragliding, the Butulú hill and El Tabacal lagoon.',
    ],
    linea: [
      { fecha: 'Before 1600', titulo: 'Doymas and Bulucaymas', texto: 'Panche clans live in the valley; El Tabacal lagoon is a place of ceremonies and offerings.' },
      { titulo: 'Founding', texto: 'On June 12 the judge Alonso Vásquez de Cisneros founds the town, first called Chambata and later San Juan de la Vega.' },
      { titulo: 'Parish', texto: 'La Vega becomes a parish; Father Matías Cabal de Melodías y Pinzón says the first Mass.' },
      { titulo: 'The Tuna Festival takes hold', texto: 'The 412th anniversary is celebrated in June with the Tuna Festival and 10 years of the Tuna San Juan de La Vega.' },
      { fecha: 'Today', titulo: 'Rest and adventure an hour from Bogotá', texto: 'Coffee, fruit, pools, paragliding, the Butulú hill and El Tabacal lagoon make La Vega one of the closest getaways from the capital.' },
    ],
    curiosos: [
      'Its official name is San Juan de La Vega, and in its early years it was called Chambata.',
      'El Tabacal lagoon has a floating island that used to drift with the time of day.',
      'According to tradition, the Panche named the lagoon after the tobacco fields around it.',
      'The Dulce River runs through the town.',
      'From the Butulú hill, about a 2-hour walk from the main square, you can see the whole valley.',
      'It is the Gualivá town closest to Bogotá: about 54 km along the road to Medellín.',
    ],
    fiestas: [
      { nombre: 'Founding of La Vega', descripcion: 'Anniversary of the 1605 founding.' },
      { nombre: 'Tuna Festival', descripcion: 'University and student tunas (traditional minstrel groups) fill the park in June as part of the anniversary.' },
    ],
  },
};

/** Fechas especiales de Colombia en inglés (mismo orden que FECHAS_COLOMBIA). */
export const FECHAS_COLOMBIA_EN: Array<{ nombre: string; descripcion: string }> = [
  { nombre: 'New Year’s Day', descripcion: 'The year begins: riverside picnics and pools in the warm lowlands.' },
  { nombre: 'Labor Day', descripcion: 'National holiday.' },
  { nombre: 'Independence Day', descripcion: 'The 1810 cry of independence: flags, parades and bands.' },
  { nombre: 'Battle of Boyacá', descripcion: 'Anniversary of the 1819 battle that sealed independence.' },
  { nombre: 'Night of the Little Candles', descripcion: 'Candles and lanterns in streets and windows on the eve of the Immaculate Conception.' },
  { nombre: 'Immaculate Conception', descripcion: 'National holiday and the start of the Christmas season.' },
  { nombre: 'Christmas Novena', descripcion: 'December 16 to 24: novena prayers, carols and natilla with buñuelos.' },
  { nombre: 'Christmas Day', descripcion: 'National holiday.' },
  { nombre: 'New Year’s Eve', descripcion: 'Saying goodbye to the year with family and friends.' },
];

export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
