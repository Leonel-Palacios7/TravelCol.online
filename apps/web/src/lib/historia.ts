/**
 * Historia, línea del tiempo y datos curiosos de cada municipio, en español e inglés.
 *
 * Fuentes (consultadas en diciembre de 2026): artículos de Wikipedia en español «Villeta
 * (Cundinamarca)», «Sasaima» y «La Vega (Cundinamarca)»; Colombia Travel (ProColombia) para
 * Villeta; Canal Trece y la Gobernación de Cundinamarca para los festivales. Las cifras de
 * población son proyecciones citadas por esas fuentes y se muestran redondeadas.
 * Si la alcaldía publica una reseña oficial distinta, prevalece la de la alcaldía.
 */

import type { FotoClave } from './fotos';

export type Bilingue = { es: string; en: string };

export interface Hito {
  /** Año (o periodo) tal como se muestra en la línea del tiempo. */
  fecha: string;
  /** Época histórica (prehispánica, colonia, república, hoy…). */
  era: Bilingue;
  /** Imagen de referencia (fotografía de la región, no del hecho histórico). */
  foto: FotoClave;
  titulo: Bilingue;
  texto: Bilingue;
}

export interface DatoCurioso {
  icono: 'montana' | 'termometro' | 'personas' | 'mapa' | 'dulce' | 'iglesia' | 'nombre' | 'estrella' | 'agua' | 'cafe';
  dato: Bilingue;
  detalle: Bilingue;
}

export interface HistoriaMunicipio {
  slug: string;
  nombre: string;
  /** Lema corto para el encabezado. */
  apodo: Bilingue;
  fundacion: { fecha: string; iso: string; por: Bilingue };
  gentilicio: Bilingue;
  patrono: Bilingue;
  pueblosOriginarios: Bilingue;
  /** Párrafos de la reseña histórica. */
  relato: Bilingue[];
  lineaTiempo: Hito[];
  datos: DatoCurioso[];
  fuentes: Array<{ nombre: string; url: string }>;
}

export const HISTORIAS: Record<string, HistoriaMunicipio> = {
  villeta: {
    slug: 'villeta',
    nombre: 'Villeta',
    apodo: { es: 'La Ciudad Dulce de Colombia', en: 'Colombia’s Sweet City' },
    fundacion: { fecha: '29 de septiembre de 1551', iso: '1551-09-29', por: { es: 'Alonso de Olalla y Hernando de Alcocer', en: 'Alonso de Olalla and Hernando de Alcocer' } },
    gentilicio: { es: 'villetano, villetana', en: 'villetano / villetana' },
    patrono: { es: 'San Miguel Arcángel', en: 'Saint Michael the Archangel' },
    pueblosOriginarios: { es: 'Chapaimas, de la nación panche', en: 'The Chapaimas, of the Panche nation' },
    relato: [
      {
        es: 'Antes de la llegada de los españoles, el valle del río Villeta era territorio de los chapaimas, uno de los pueblos de la nación panche, conocidos en las crónicas de la Conquista como guerreros temidos de las tierras cálidas que bajan hacia el río Magdalena.',
        en: 'Before the Spanish arrived, the Villeta river valley was home to the Chapaimas, one of the peoples of the Panche nation, described in the chronicles of the Conquest as feared warriors of the warm lands that descend toward the Magdalena River.',
      },
      {
        es: 'En 1548 el gobierno colonial decidió abrir un camino desde el río Magdalena hasta Santafé, y ese camino dejaba la cuenca del río Negro justo donde hoy está el pueblo. Allí, el 29 de septiembre de 1551, día de San Miguel Arcángel, Alonso de Olalla y Hernando de Alcocer fundaron la Villa de San Miguel. Como el poblado no cumplía los requisitos de una villa según las Leyes de Indias, se le llamó «La Villeta».',
        en: 'In 1548 the colonial government decided to open a road from the Magdalena River to Santafé, and that road left the Negro River basin right where the town stands today. There, on 29 September 1551, Saint Michael’s Day, Alonso de Olalla and Hernando de Alcocer founded the Villa de San Miguel. Because the settlement did not meet the requirements of a “villa” under the Laws of the Indies, it was called “La Villeta”, the little villa.',
      },
      {
        es: 'Como paso obligado entre Santafé y el Magdalena, Villeta vio pasar la historia del país: allí se reunieron los comuneros de José Antonio Galán en 1781, por allí huyó el virrey Juan de Sámano tras la batalla de Boyacá en 1819 y entre 1898 y 1900 fue sede del gobierno del presidente Manuel Antonio Sanclemente.',
        en: 'As the mandatory stop between Santafé and the Magdalena, Villeta watched the country’s history go by: José Antonio Galán’s Comuneros gathered there in 1781, Viceroy Juan de Sámano fled through it after the Battle of Boyacá in 1819, and between 1898 and 1900 it was the seat of President Manuel Antonio Sanclemente’s government.',
      },
      {
        es: 'La caña de azúcar definió su identidad. En 1840 se instaló en la hacienda de Cune el primer trapiche hidráulico de la zona y la panela se volvió el sello del municipio. Desde 1977 Villeta celebra cada enero el Festival Turístico y Reinado Nacional de la Panela, un homenaje a los campesinos paneleros del país.',
        en: 'Sugarcane shaped its identity. In 1840 the area’s first water-powered sugar mill was installed at the Cune estate, and panela became the town’s hallmark. Since 1977 Villeta has celebrated the National Panela Festival and Pageant every January, a tribute to the country’s panela farmers.',
      },
    ],
    lineaTiempo: [
      { fecha: 'Antes de 1540', era: { es: 'Época prehispánica', en: 'Pre-Hispanic era' }, foto: 'atardecerMontanas', titulo: { es: 'Territorio de los chapaimas', en: 'Land of the Chapaimas' }, texto: { es: 'Los chapaimas, de la nación panche, habitan el valle del río Villeta, en las tierras cálidas que bajan al Magdalena.', en: 'The Chapaimas, of the Panche nation, live in the Villeta river valley, in the warm lands that descend to the Magdalena.' } },
      { fecha: '1551', era: { es: 'Colonia', en: 'Colonial era' }, foto: 'calleColonial', titulo: { es: 'Fundación de la Villa de San Miguel', en: 'Founding of the Villa de San Miguel' }, texto: { es: 'El 29 de septiembre, día de San Miguel Arcángel, Alonso de Olalla y Hernando de Alcocer fundan el pueblo junto al camino que unía el río Magdalena con Santafé.', en: 'On 29 September, Saint Michael’s Day, Alonso de Olalla and Hernando de Alcocer found the town beside the road linking the Magdalena River with Santafé.' } },
      { fecha: '1781', era: { es: 'Colonia', en: 'Colonial era' }, foto: 'pueblo', titulo: { es: 'Los comuneros en la plaza', en: 'The Comuneros in the square' }, texto: { es: 'José Antonio Galán reúne a los comuneros en una casa del costado occidental de la plaza, en plena rebelión contra los impuestos coloniales.', en: 'José Antonio Galán gathers the Comuneros in a house on the west side of the square, in the middle of the revolt against colonial taxes.' } },
      { fecha: '1819', era: { es: 'Independencia', en: 'Independence' }, foto: 'sendero', titulo: { es: 'Huye el último virrey', en: 'The last viceroy flees' }, texto: { es: 'El 9 de agosto, dos días después de la batalla de Boyacá, el virrey Juan de Sámano pasa por Villeta huyendo hacia Honda.', en: 'On 9 August, two days after the Battle of Boyacá, Viceroy Juan de Sámano passes through Villeta fleeing toward Honda.' } },
      { fecha: '1840', era: { es: 'República', en: 'Republic' }, foto: 'canaAzucar', titulo: { es: 'Nace la tradición panelera', en: 'The panela tradition is born' }, texto: { es: 'En la hacienda de Cune se instala el primer trapiche movido por agua de la zona: la caña y la panela se vuelven el sello del municipio.', en: 'The area’s first water-powered sugar mill is installed at the Cune estate: sugarcane and panela become the town’s hallmark.' } },
      { fecha: '1898–1900', era: { es: 'República', en: 'Republic' }, foto: 'heroe', titulo: { es: 'Sede del Gobierno nacional', en: 'Seat of the national government' }, texto: { es: 'El presidente Manuel Antonio Sanclemente gobierna desde Villeta hasta que es depuesto el 31 de julio de 1900.', en: 'President Manuel Antonio Sanclemente governs from Villeta until he is deposed on 31 July 1900.' } },
      { fecha: '1977 – hoy', era: { es: 'Hoy', en: 'Today' }, foto: 'cascada', titulo: { es: 'La Ciudad Dulce de Colombia', en: 'Colombia’s Sweet City' }, texto: { es: 'Desde 1977 celebra el Reinado Nacional de la Panela. Hoy es la capital del Gualivá y un destino de descanso con cascadas, trapiches y fincas a dos horas de Bogotá.', en: 'It has held the National Panela Pageant since 1977. Today it is the capital of the Gualivá province and a getaway with waterfalls, sugar mills and farms two hours from Bogotá.' } },
    ],
    datos: [
      { icono: 'dulce', dato: { es: 'La Ciudad Dulce', en: 'The Sweet City' }, detalle: { es: 'Su apodo viene de la caña de azúcar y de la panela que producen sus trapiches.', en: 'Its nickname comes from sugarcane and the panela made in its mills.' } },
      { icono: 'nombre', dato: { es: '«La Villeta»', en: '“La Villeta”' }, detalle: { es: 'Se llamó así porque no cumplía los requisitos de una villa según las Leyes de Indias.', en: 'It got its name because it did not meet the requirements of a villa under the Laws of the Indies.' } },
      { icono: 'iglesia', dato: { es: 'Fundada en su fiesta', en: 'Founded on its feast day' }, detalle: { es: 'La fundación (29 de septiembre) coincide con el día de San Miguel Arcángel, su patrono.', en: 'Its founding date (29 September) is Saint Michael’s Day, its patron saint.' } },
      { icono: 'estrella', dato: { es: 'Capital por dos años', en: 'Capital for two years' }, detalle: { es: 'Entre 1898 y 1900 el presidente de Colombia despachó desde Villeta.', en: 'Between 1898 and 1900 Colombia’s president governed from Villeta.' } },
      { icono: 'montana', dato: { es: 'Unos 850 m de altitud', en: 'About 850 m above sea level' }, detalle: { es: 'Clima cálido, con temperatura media cercana a 24–25 °C.', en: 'Warm climate, with an average temperature of around 24–25 °C (75–77 °F).' } },
      { icono: 'personas', dato: { es: 'Cerca de 30.000 habitantes', en: 'About 30,000 residents' }, detalle: { es: 'Es la capital de la provincia del Gualivá.', en: 'It is the capital of the Gualivá province.' } },
    ],
    fuentes: [
      { nombre: 'Wikipedia: Villeta (Cundinamarca)', url: 'https://es.wikipedia.org/wiki/Villeta_(Cundinamarca)' },
      { nombre: 'Colombia Travel: Villeta', url: 'https://colombia.travel/es/villeta' },
      { nombre: 'Canal Trece: Festival y Reinado de la Panela', url: 'https://canaltrece.com.co/noticias/festival-reinado-de-la-panela-villeta-2019-programacion/' },
    ],
  },

  sasaima: {
    slug: 'sasaima',
    nombre: 'Sasaima',
    apodo: { es: 'La tierra del cacique Cacaima', en: 'The land of Chief Cacaima' },
    fundacion: { fecha: '3 de junio de 1605', iso: '1605-06-03', por: { es: 'Auto del oidor Alonso Vásquez de Cisneros, de la Real Audiencia de Santafé', en: 'Order of judge Alonso Vásquez de Cisneros, of the Royal Audience of Santafé' } },
    gentilicio: { es: 'sasaimero, sasaimera', en: 'sasaimero / sasaimera' },
    patrono: { es: 'San Nicolás de Tolentino', en: 'Saint Nicholas of Tolentino' },
    pueblosOriginarios: { es: 'Sasaimeros, de la nación panche, bajo el cacique Cacaima', en: 'The Sasaimeros, of the Panche nation, led by Chief Cacaima' },
    relato: [
      {
        es: 'Sasaima lleva el nombre de su cacique. Los sasaimeros, de la nación panche, vivían bajo el mando del gran señor Cacaima, y de esa voz indígena viene el nombre del municipio. La tradición le atribuye el significado «ante mí lo vuestro»; otra explicación lo relaciona con la terminación «aima», «tierra de alguien», que comparte con Anapoima, Anolaima y Nocaima.',
        en: 'Sasaima is named after its chief. The Sasaimeros, of the Panche nation, lived under the great lord Cacaima, and the town’s name comes from that indigenous word. Tradition says it means “before me, what is yours”; another explanation links it to the ending “aima”, “someone’s land”, shared with Anapoima, Anolaima and Nocaima.',
      },
      {
        es: 'A comienzos de 1541 llegó Hernán Pérez de Quesada. En los combates ardió la ranchería de Cacaima, en lo que hoy es la vereda El Mojón, y el cacique se trasladó cerca del río Gualivá. En 1550 fray Fernando de Montoya, primer evangelizador de la región, lo bautizó con el nombre de Francisco Toto.',
        en: 'In early 1541 Hernán Pérez de Quesada arrived. During the fighting, Cacaima’s village, in what is now the El Mojón rural district, burned down, and the chief moved near the Gualivá River. In 1550 Friar Fernando de Montoya, the region’s first missionary, baptized him Francisco Toto.',
      },
      {
        es: 'El 3 de junio de 1605, por auto de la Real Audiencia de Santafé, el oidor Alonso Vásquez de Cisneros dispuso la fundación del «Nuevo Pueblo de Sasaima». Ese mismo año se levantó la capilla de Santa Bárbara. En 1770 el pueblo fue erigido en parroquia y consagrado a San Nicolás de Tolentino, su patrono.',
        en: 'On 3 June 1605, by order of the Royal Audience of Santafé, judge Alonso Vásquez de Cisneros ordered the founding of the “New Town of Sasaima”. The Santa Bárbara chapel was built that same year. In 1770 the town became a parish dedicated to Saint Nicholas of Tolentino, its patron saint.',
      },
      {
        es: 'Hoy Sasaima combina el turismo de naturaleza con el campo: café, frutales, avicultura y artesanías en bambú. En su plaza, el monumento al Indio Cacaima recuerda a quien dio nombre al pueblo.',
        en: 'Today Sasaima combines nature tourism with farming: coffee, fruit, poultry and bamboo crafts. In its main square, the monument to Cacaima remembers the man who gave the town its name.',
      },
    ],
    lineaTiempo: [
      { fecha: 'Antes de 1541', era: { es: 'Época prehispánica', en: 'Pre-Hispanic era' }, foto: 'heroe', titulo: { es: 'El señorío de Cacaima', en: 'Cacaima’s domain' }, texto: { es: 'Los sasaimeros, de la nación panche, viven en estas montañas bajo el mando del cacique Cacaima, que daría nombre al pueblo.', en: 'The Sasaimeros, of the Panche nation, live in these mountains under Chief Cacaima, who would give the town its name.' } },
      { fecha: '1541 – 1550', era: { es: 'Conquista', en: 'Conquest' }, foto: 'sendero', titulo: { es: 'Conquista y evangelización', en: 'Conquest and evangelization' }, texto: { es: 'Llega Hernán Pérez de Quesada y arde la ranchería de Cacaima en El Mojón. En 1550 fray Fernando de Montoya bautiza al cacique como Francisco Toto.', en: 'Hernán Pérez de Quesada arrives and Cacaima’s village in El Mojón burns. In 1550 Friar Fernando de Montoya baptizes the chief as Francisco Toto.' } },
      { fecha: '1605', era: { es: 'Colonia', en: 'Colonial era' }, foto: 'calleColonial', titulo: { es: 'Fundación del Nuevo Pueblo de Sasaima', en: 'Founding of the New Town of Sasaima' }, texto: { es: 'El 3 de junio, por auto de la Real Audiencia de Santafé, el oidor Alonso Vásquez de Cisneros ordena la fundación; se levanta la capilla de Santa Bárbara.', en: 'On 3 June, by order of the Royal Audience of Santafé, judge Alonso Vásquez de Cisneros orders the founding; the Santa Bárbara chapel is built.' } },
      { fecha: '1770', era: { es: 'Colonia', en: 'Colonial era' }, foto: 'pueblo', titulo: { es: 'Parroquia de San Nicolás de Tolentino', en: 'Parish of Saint Nicholas of Tolentino' }, texto: { es: 'El pueblo es erigido en parroquia y consagrado a San Nicolás de Tolentino, cuya imagen había llegado en 1756.', en: 'The town becomes a parish dedicated to Saint Nicholas of Tolentino, whose image had arrived in 1756.' } },
      { fecha: 'Hoy', era: { es: 'Hoy', en: 'Today' }, foto: 'cafe', titulo: { es: 'Café, ríos y caminos reales', en: 'Coffee, rivers and colonial trails' }, texto: { es: 'Turismo de naturaleza, fincas de café y frutales, artesanías en bambú y el monumento al Indio Cacaima en la plaza.', en: 'Nature tourism, coffee and fruit farms, bamboo crafts and the monument to Cacaima in the main square.' } },
    ],
    datos: [
      { icono: 'nombre', dato: { es: 'Nombre de cacique', en: 'Named after a chief' }, detalle: { es: '«Sasaima» viene de Cacaima, el cacique panche que gobernaba la región.', en: '“Sasaima” comes from Cacaima, the Panche chief who ruled the region.' } },
      { icono: 'estrella', dato: { es: 'Nueve días de diferencia', en: 'Nine days apart' }, detalle: { es: 'El mismo oidor que ordenó fundar Sasaima (3 de junio de 1605) fundó La Vega el 12 de junio.', en: 'The same judge who ordered Sasaima’s founding (3 June 1605) founded La Vega on 12 June.' } },
      { icono: 'agua', dato: { es: 'Unos 2.800 mm de lluvia al año', en: 'About 2,800 mm of rain a year' }, detalle: { es: 'Por eso sus ríos, cascadas y pozos, como Pozo Azul y Las Caicas.', en: 'That is why it has so many rivers, waterfalls and pools, like Pozo Azul and Las Caicas.' } },
      { icono: 'montana', dato: { es: 'Entre 1.150 y 1.200 m', en: 'Between 1,150 and 1,200 m' }, detalle: { es: 'Clima templado, con temperatura promedio de 24 °C.', en: 'Mild climate, with an average temperature of 24 °C (75 °F).' } },
      { icono: 'cafe', dato: { es: 'Café y bambú', en: 'Coffee and bamboo' }, detalle: { es: 'Su economía mezcla café, frutales y avicultura con artesanías en bambú.', en: 'Its economy mixes coffee, fruit and poultry with bamboo crafts.' } },
      { icono: 'personas', dato: { es: 'Cerca de 11.500 habitantes', en: 'About 11,500 residents' }, detalle: { es: 'Con los centros poblados de Santa Inés y Santa Cruz.', en: 'Including the villages of Santa Inés and Santa Cruz.' } },
    ],
    fuentes: [{ nombre: 'Wikipedia: Sasaima', url: 'https://es.wikipedia.org/wiki/Sasaima' }],
  },

  'la-vega': {
    slug: 'la-vega',
    nombre: 'La Vega',
    apodo: { es: 'San Juan de La Vega', en: 'San Juan de La Vega' },
    fundacion: { fecha: '12 de junio de 1605', iso: '1605-06-12', por: { es: 'El oidor Alonso Vásquez de Cisneros', en: 'Judge Alonso Vásquez de Cisneros' } },
    gentilicio: { es: 'veguno, veguna', en: 'veguno / veguna' },
    patrono: { es: 'San Juan Apóstol', en: 'Saint John the Apostle' },
    pueblosOriginarios: { es: 'Doymas y bulucaymas, clanes de la nación panche', en: 'The Doymas and Bulucaymas, clans of the Panche nation' },
    relato: [
      {
        es: 'Antes de la Conquista, estas tierras eran de los doymas y los bulucaymas, clanes de la nación panche. El valle donde hoy está el pueblo recoge las aguas del río Tabacal y del río Dulce, que cruza el casco urbano.',
        en: 'Before the Conquest, these lands belonged to the Doymas and Bulucaymas, clans of the Panche nation. The valley where the town stands collects the waters of the Tabacal and Dulce rivers, the latter crossing the town center.',
      },
      {
        es: 'Su nombre describe el paisaje: «vega» viene de la voz prerromana «vaica», la tierra baja y fértil regada por un río. El pueblo se llamó primero Chambata, luego La Vega y más tarde San Juan de La Vega, al ser consagrado al apóstol San Juan.',
        en: 'Its name describes the landscape: “vega” comes from the pre-Roman word “vaica”, low, fertile land watered by a river. The town was first called Chambata, then La Vega, and later San Juan de La Vega, when it was dedicated to Saint John the Apostle.',
      },
      {
        es: 'El 12 de junio de 1605 el oidor Alonso Vásquez de Cisneros fundó el pueblo, nueve días después de ordenar la fundación de Sasaima. En 1777 fue erigida en parroquia y el 9 de noviembre de 1793 se convirtió en municipio.',
        en: 'On 12 June 1605 judge Alonso Vásquez de Cisneros founded the town, nine days after ordering Sasaima’s founding. In 1777 it became a parish, and on 9 November 1793 it became a municipality.',
      },
      {
        es: 'A una hora de Bogotá por la vía a Medellín, La Vega se volvió destino de descanso y aventura: la Laguna El Tabacal, el cerro del Butulú, desde donde en días despejados se ve el Nevado del Ruiz, y cada junio el Festival Departamental de Tunas, que coincide con el cumpleaños del municipio.',
        en: 'One hour from Bogotá on the road to Medellín, La Vega became a getaway for rest and adventure: El Tabacal Lagoon, Butulú hill, from which the Nevado del Ruiz volcano can be seen on clear days, and every June the Departmental Tuna Festival, held around the town’s birthday.',
      },
    ],
    lineaTiempo: [
      { fecha: 'Antes de 1605', era: { es: 'Época prehispánica', en: 'Pre-Hispanic era' }, foto: 'palmas', titulo: { es: 'Doymas y bulucaymas', en: 'Doymas and Bulucaymas' }, texto: { es: 'Clanes de la nación panche habitan el valle fértil que riegan los ríos Tabacal y Dulce.', en: 'Clans of the Panche nation live in the fertile valley watered by the Tabacal and Dulce rivers.' } },
      { fecha: '1605', era: { es: 'Colonia', en: 'Colonial era' }, foto: 'calleColonial', titulo: { es: 'Fundación de San Juan de La Vega', en: 'Founding of San Juan de La Vega' }, texto: { es: 'El 12 de junio, nueve días después de ordenar la de Sasaima, el oidor Alonso Vásquez de Cisneros funda el pueblo, primero llamado Chambata.', en: 'On 12 June, nine days after ordering Sasaima’s, judge Alonso Vásquez de Cisneros founds the town, first called Chambata.' } },
      { fecha: '1777 – 1793', era: { es: 'Colonia', en: 'Colonial era' }, foto: 'pueblo', titulo: { es: 'De parroquia a municipio', en: 'From parish to municipality' }, texto: { es: 'En 1777 se erige la parroquia y el 9 de noviembre de 1793 La Vega se convierte en municipio.', en: 'The parish is established in 1777, and on 9 November 1793 La Vega becomes a municipality.' } },
      { fecha: 'Hoy', era: { es: 'Hoy', en: 'Today' }, foto: 'parapente', titulo: { es: 'Aventura a una hora de Bogotá', en: 'Adventure one hour from Bogotá' }, texto: { es: 'La Laguna El Tabacal, el cerro del Butulú, deportes de aventura y, cada junio, el Festival Departamental de Tunas en el cumpleaños del municipio.', en: 'El Tabacal Lagoon, Butulú hill, adventure sports and, every June, the Departmental Tuna Festival on the town’s birthday.' } },
    ],
    datos: [
      { icono: 'nombre', dato: { es: '¿Por qué «La Vega»?', en: 'Why “La Vega”?' }, detalle: { es: 'Una vega es tierra baja y fértil regada por un río: así es el valle del pueblo.', en: 'A “vega” is low, fertile land watered by a river: just like the town’s valley.' } },
      { icono: 'montana', dato: { es: 'Del Butulú al Ruiz', en: 'From Butulú to the Ruiz' }, detalle: { es: 'Desde el cerro del Butulú, en días despejados, se alcanza a ver el Nevado del Ruiz.', en: 'From Butulú hill, on clear days, you can see the Nevado del Ruiz volcano.' } },
      { icono: 'agua', dato: { es: 'Laguna a 7 km', en: 'A lagoon 7 km away' }, detalle: { es: 'La Laguna El Tabacal queda en la vereda del mismo nombre.', en: 'El Tabacal Lagoon is in the rural district of the same name.' } },
      { icono: 'estrella', dato: { es: 'Cumpleaños con tunas', en: 'A birthday with tunas' }, detalle: { es: 'El Festival Departamental de Tunas se celebra en junio, mes de su fundación.', en: 'The Departmental Tuna Festival (student music groups) is held in June, its founding month.' } },
      { icono: 'termometro', dato: { es: 'Entre 22 y 27 °C', en: 'Between 22 and 27 °C' }, detalle: { es: 'A unos 1.230 m de altitud y 54 km de Bogotá.', en: 'At about 1,230 m above sea level and 54 km from Bogotá.' } },
      { icono: 'personas', dato: { es: 'Cerca de 19.300 habitantes', en: 'About 19,300 residents' }, detalle: { es: 'Repartidos en el casco urbano y 26 veredas.', en: 'Spread across the town center and 26 rural districts.' } },
    ],
    fuentes: [
      { nombre: 'Wikipedia: La Vega (Cundinamarca)', url: 'https://es.wikipedia.org/wiki/La_Vega_(Cundinamarca)' },
      { nombre: 'Gobernación de Cundinamarca: Festival de Tunas', url: 'https://www.cundinamarca.gov.co/noticias/la-tuna-escaleon-de-cogua-gran-ganadora-del-xxix-festival-departamental-de-tunas-de-la-vega' },
    ],
  },
};

export const ORDEN_HISTORIAS = ['villeta', 'sasaima', 'la-vega'] as const;
