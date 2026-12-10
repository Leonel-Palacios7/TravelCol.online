/**
 * Historia, línea del tiempo, datos curiosos y fechas especiales de cada municipio.
 *
 * Contenido redactado por TravelCol a partir de fuentes públicas (listadas en `fuentes`). Las fechas
 * son las que esas fuentes registran; cuando una fuente da dos versiones, se dice. Antes de imprimir
 * material oficial conviene validarlo con la casa de la cultura o la alcaldía de cada municipio.
 * Revisado: diciembre de 2026.
 */

import type { FotoClave } from './fotos';
import { FECHAS_COLOMBIA_EN, HISTORIAS_EN, MONTHS_EN } from './historia-en';

type Idioma = 'es' | 'en';

export type Etapa = 'prehispanica' | 'colonia' | 'republica' | 'hoy';

export const ETAPAS: Record<Etapa, string> = {
  prehispanica: 'Época prehispánica',
  colonia: 'Conquista y Colonia',
  republica: 'República',
  hoy: 'Hoy',
};
export const ETAPAS_EN: Record<Etapa, string> = {
  prehispanica: 'Pre-Hispanic era',
  colonia: 'Conquest and colonial era',
  republica: 'Republic',
  hoy: 'Today',
};

export interface Hito {
  /** Año o fecha como se muestra ("1551", "c. 1548", "Siglo XVI"). */
  fecha: string;
  etapa: Etapa;
  titulo: string;
  texto: string;
  /** Imagen de referencia (catálogo de src/lib/fotos.ts). No es una foto histórica del hecho. */
  foto?: FotoClave;
}

export interface Fuente {
  nombre: string;
  url: string;
}

/** Fecha especial que se repite cada año (mes 1-12). */
export interface FechaEspecial {
  mes: number;
  dia: number;
  /** Duración en días (para fiestas de varios días). */
  dias?: number;
  nombre: string;
  descripcion: string;
  /** Cuando el día exacto cambia cada año: el texto lo aclara y se muestra "fecha aproximada". */
  aproximada?: boolean;
}

export interface HistoriaMunicipio {
  slug: string;
  nombre: string;
  apodo: string;
  fundacion: string;
  pueblo: string;
  /** Introducción de 2 o 3 párrafos. */
  relato: string[];
  linea: Hito[];
  curiosos: string[];
  fiestas: FechaEspecial[];
  fuentes: Fuente[];
}

const WIKI = (titulo: string, url: string): Fuente => ({ nombre: `Wikipedia: ${titulo}`, url });

export const HISTORIAS: Record<string, HistoriaMunicipio> = {
  villeta: {
    slug: 'villeta',
    nombre: 'Villeta',
    apodo: 'La Ciudad Dulce de Colombia',
    fundacion: '29 de septiembre de 1551',
    pueblo: 'Chapaimas, de la nación Panche',
    relato: [
      'Antes de la llegada de los españoles, el valle del río Villeta era territorio de los chapaimas, un grupo de la nación Panche que los cronistas describieron como guerreros temidos. Por aquí pasaba una senda indígena que unía la sabana con el río Magdalena.',
      'Villeta nació como posada en ese paso. Hacia 1548 la Real Audiencia ordenó abrir un camino entre el Magdalena y Santafé, y en 1551 se atribuye a Alonso de Olalla y Hernando de Alcocer la fundación de la Villa de San Miguel. Su nombre, "pequeña villa", recuerda que el poblado no alcanzaba los requisitos de las Leyes de Indias para ser una villa completa.',
      'Con la caña de azúcar llegada en los primeros años, los trapiches se volvieron el corazón de su economía. En 1840 funcionó aquí el primer trapiche hidráulico de la región y hoy Villeta celebra cada enero el Reinado Nacional de la Panela, la fiesta que le dio fama de Ciudad Dulce.',
    ],
    linea: [
      { fecha: 'Antes de 1540', etapa: 'prehispanica', foto: 'palmas', titulo: 'Tierra panche', texto: 'Los chapaimas, de la nación Panche, habitan el valle del río Villeta y recorren la senda que siglos después sería el Camino Real hacia Honda.' },
      { fecha: '1551', etapa: 'colonia', foto: 'calleColonial', titulo: 'Fundación de la Villa de San Miguel', texto: 'Nace como posada en el camino entre el río Magdalena y Santafé. El 29 de septiembre se atribuye su fundación a Alonso de Olalla y Hernando de Alcocer; San Miguel Arcángel queda como patrono y pronto llegan la caña de azúcar y los primeros trapiches.' },
      { fecha: '1840', etapa: 'republica', foto: 'canaAzucar', titulo: 'Primer trapiche hidráulico', texto: 'En la hacienda Cune, Timoteo Román instala el primer trapiche movido por agua de la región. La panela se vuelve el motor de la economía local.' },
      { fecha: '1898–1900', etapa: 'republica', foto: 'pueblo', titulo: 'Capital ejecutiva de Colombia', texto: 'El presidente Manuel Antonio Sanclemente gobierna el país desde Villeta hasta que es depuesto el 31 de julio de 1900.' },
      { fecha: '1977', etapa: 'republica', titulo: 'Nace el Reinado Nacional de la Panela', texto: 'Comienza el Festival Turístico y Reinado Nacional de la Panela, la fiesta que le da a Villeta el nombre de Ciudad Dulce.' },
      { fecha: 'Hoy', etapa: 'hoy', foto: 'cascada', titulo: 'Destino turístico de Cundinamarca', texto: 'A unas dos horas de Bogotá, Villeta combina tradición panelera, cascadas como el Salto de los Micos y un reinado que sigue convocando al país cada enero.' },
    ],
    curiosos: [
      'Fue capital ejecutiva de Colombia entre 1898 y 1900: el presidente Sanclemente despachaba desde aquí.',
      'Su nombre significa "pequeña villa".',
      'El Salto de los Micos reúne siete cascadas a unos 15 minutos a pie del centro.',
      'Una formación geológica de los Andes, el Grupo Villeta, lleva el nombre del municipio.',
      'El pintor Epifanio Garay murió en su casa de Villeta en 1903.',
      'Los ríos Dulce y Bituima se unen justo antes del casco urbano para formar el río Villeta.',
    ],
    fiestas: [
      { mes: 1, dia: 22, dias: 4, aproximada: true, nombre: 'Festival Turístico y Reinado Nacional de la Panela', descripcion: 'La gran fiesta de la Ciudad Dulce: desfiles, conciertos y el reinado. Se hace en enero; en 2026 fue del 22 al 25.' },
      { mes: 8, dia: 15, aproximada: true, nombre: 'Festival Departamental de Bandas', descripcion: 'Bandas de todo Cundinamarca se reúnen cada agosto; ya supera las 49 ediciones.' },
      { mes: 9, dia: 29, nombre: 'Fundación de Villeta y día de San Miguel Arcángel', descripcion: 'Aniversario de la fundación de 1551 y fiesta del patrono.' },
    ],
    fuentes: [
      WIKI('Villeta (Cundinamarca)', 'https://es.wikipedia.org/wiki/Villeta_(Cundinamarca)'),
      WIKI('Camino Real Honda-Santa Fe de Bogotá', 'https://es.wikipedia.org/wiki/Camino_Real_Honda-Santa_Fe_de_Bogot%C3%A1'),
      { nombre: 'Canal Trece: 42 años del Reinado de la Panela (2019)', url: 'https://canaltrece.com.co/noticias/festival-reinado-de-la-panela-villeta-2019-programacion/' },
      { nombre: 'Alcaldía de Bogotá: Festival de la Panela 2026', url: 'https://bogota.gov.co/mi-ciudad/cultura-recreacion-y-deporte/festival-de-la-panela-en-villeta-del-22-al-25-de-enero-2026' },
      { nombre: 'Gobernación de Cundinamarca: 50 años del Festival de Bandas', url: 'https://www.cundinamarca.gov.co/noticias/villeta-se-prepara-para-el-xlix-festival-de-bandas' },
    ],
  },
  sasaima: {
    slug: 'sasaima',
    nombre: 'Sasaima',
    apodo: 'El jardín de los encantos',
    fundacion: '3 de junio de 1605',
    pueblo: 'Sasaimeros, de la nación Panche, bajo el cacique Cacaima',
    relato: [
      'Sasaima lleva el nombre de su señor indígena. Los sasaimeros, de la nación Panche, obedecían al cacique Cacaima, y la explicación más aceptada es que el nombre del pueblo es una transformación del suyo. Otra lectura lo relaciona con la voz "aima", "tierra de alguien", la misma que se oye en Anolaima, Anapoima y Nocaima.',
      'A comienzos de 1541 llegó Hernán Pérez de Quesada, quemó la ranchería de Cacaima y el cacique se refugió cerca del río Gualivá. En 1550 fray Fernando de Montoya bautizó al cacique como Francisco Toto. El 3 de junio de 1605 el oidor Alonso Vásquez de Cisneros dispuso la fundación del Nuevo Pueblo de Sasaima.',
      'Desde 1770 el pueblo está consagrado a San Nicolás de Tolentino. Hoy vive del café, los frutales, la avicultura y el turismo de fincas, con cuevas, petroglifos y caminos reales que guardan su pasado panche.',
    ],
    linea: [
      { fecha: 'Antes de 1541', etapa: 'prehispanica', foto: 'heroe', titulo: 'El señorío de Cacaima', texto: 'Los sasaimeros, de la nación Panche, viven en las lomas del Gualivá bajo el mando del cacique Cacaima, que le da nombre al pueblo.' },
      { fecha: '1541', etapa: 'colonia', foto: 'sendero', titulo: 'Llegan los conquistadores', texto: 'Hernán Pérez de Quesada incendia la ranchería de Cacaima, en la actual vereda El Mojón. En 1550 fray Fernando de Montoya bautiza al cacique como Francisco Toto.' },
      { fecha: '1605', etapa: 'colonia', foto: 'calleColonial', titulo: 'Fundación del Nuevo Pueblo de Sasaima', texto: 'El 3 de junio, por auto de la Real Audiencia, el oidor Alonso Vásquez de Cisneros dispone la fundación. Ese mismo año se levanta la capilla de Santa Bárbara.' },
      { fecha: '1770', etapa: 'colonia', titulo: 'Parroquia de San Nicolás de Tolentino', texto: 'Sasaima es erigida en parroquia y consagrada a San Nicolás de Tolentino, cuya imagen había llegado en 1756.' },
      { fecha: '1943', etapa: 'republica', foto: 'pueblo', titulo: 'El templo actual', texto: 'Se construye la iglesia principal, inspirada en la antigua capilla de Santa Bárbara.' },
      { fecha: 'Hoy', etapa: 'hoy', foto: 'cafe', titulo: 'Café, frutales y turismo de fincas', texto: 'Sasaima vive del café, los frutales, la avicultura y el turismo de fincas, con cuevas, petroglifos y caminos reales que guardan su pasado panche.' },
    ],
    curiosos: [
      'Su nombre honra al cacique Cacaima, que resistió a los españoles; un monumento lo recuerda.',
      'La capilla de Santa Bárbara data de 1605, el mismo año de la fundación.',
      'Tiene cuevas con petroglifos, como la Cueva del Indio y la de los Murciélagos.',
      'Por su territorio pasan los antiguos caminos reales hacia Villeta y Honda.',
      'Las Caicas, en el río Namay, y el Pozo Azul, en el río Dulce, son sus baños naturales más conocidos.',
      'El Tiempo la llamó "el jardín de los encantos" por sus fincas, flores y frutales.',
    ],
    fiestas: [
      { mes: 6, dia: 3, nombre: 'Fundación de Sasaima', descripcion: 'Aniversario del auto de fundación de 1605.' },
      { mes: 9, dia: 10, nombre: 'Fiestas de San Nicolás de Tolentino', descripcion: 'Fiesta del santo patrono, con procesión y actividades en la plaza.' },
    ],
    fuentes: [
      WIKI('Sasaima', 'https://es.wikipedia.org/wiki/Sasaima'),
      { nombre: 'El Tiempo: Sasaima, el jardín de los encantos', url: 'https://www.eltiempo.com/archivo/documento/MAM-437086' },
    ],
  },
  'la-vega': {
    slug: 'la-vega',
    nombre: 'La Vega',
    apodo: 'San Juan de La Vega',
    fundacion: '12 de junio de 1605',
    pueblo: 'Doymas y bulucaymas, clanes de la nación Panche',
    relato: [
      'El valle donde se unen varias quebradas fue tierra de los doymas y bulucaymas, clanes panches. La laguna de El Tabacal, a unos 10 kilómetros del pueblo, conserva leyendas de esa época: ofrendas de oro, danzas rituales y el origen del loto que flota en sus aguas.',
      'El 12 de junio de 1605 el oidor Alonso Vásquez de Cisneros fundó el pueblo, que primero se llamó Chambata y pronto quedó registrado como San Juan de la Vega. "Vega" viene de una voz muy antigua que nombra la tierra baja y fértil regada por un río, y "San Juan" del apóstol al que se consagró la población.',
      'En 1777 fue erigida parroquia. Hoy, a una hora de Bogotá, La Vega vive del café, las frutas y un turismo de descanso y aventura: piscinas, parapente, el cerro del Butulú y la laguna de El Tabacal.',
    ],
    linea: [
      { fecha: 'Antes de 1600', etapa: 'prehispanica', foto: 'atardecerMontanas', titulo: 'Doymas y bulucaymas', texto: 'Clanes de la nación Panche habitan el valle; la laguna de El Tabacal es lugar de ceremonias y ofrendas.' },
      { fecha: '1605', etapa: 'colonia', foto: 'calleColonial', titulo: 'Fundación', texto: 'El 12 de junio el oidor Alonso Vásquez de Cisneros funda el pueblo, llamado al principio Chambata y luego San Juan de la Vega.' },
      { fecha: '1777', etapa: 'colonia', foto: 'pueblo', titulo: 'Parroquia', texto: 'La Vega es erigida en parroquia; el padre Matías Cabal de Melodías y Pinzón dice la primera misa.' },
      { fecha: '2017', etapa: 'republica', titulo: 'El Festival de Tunas se consolida', texto: 'El aniversario 412 se celebra en junio con el Festival de Tunas y los 10 años de la Tuna San Juan de La Vega.' },
      { fecha: 'Hoy', etapa: 'hoy', foto: 'parapente', titulo: 'Descanso y aventura a una hora de Bogotá', texto: 'Café, frutas, piscinas, parapente, el cerro del Butulú y la laguna de El Tabacal hacen de La Vega uno de los destinos más cercanos a la capital.' },
    ],
    curiosos: [
      'Su nombre oficial es San Juan de La Vega y en sus primeros años se llamó Chambata.',
      'La laguna de El Tabacal tiene una isla flotante que antes se movía según la hora del día.',
      'Según la tradición, los panches nombraron la laguna por los cultivos de tabaco que la rodeaban.',
      'El río Dulce atraviesa el pueblo.',
      'Desde el cerro del Butulú, a unas 2 horas a pie del parque, se ve todo el valle.',
      'Es el municipio del Gualivá más cercano a Bogotá: unos 54 km por la vía a Medellín.',
    ],
    fiestas: [
      { mes: 6, dia: 12, nombre: 'Fundación de La Vega', descripcion: 'Aniversario de la fundación de 1605.' },
      { mes: 6, dia: 15, dias: 3, aproximada: true, nombre: 'Festival de Tunas', descripcion: 'Tunas universitarias y estudiantiles llenan el parque en junio, como parte del aniversario.' },
    ],
    fuentes: [
      WIKI('La Vega (Cundinamarca)', 'https://es.wikipedia.org/wiki/La_Vega_(Cundinamarca)'),
      WIKI('Laguna de Tabacal', 'https://es.wikipedia.org/wiki/Laguna_de_Tabacal'),
      { nombre: 'Canal Trece: Festival de Tunas de La Vega (2017)', url: 'https://canaltrece.com.co/noticias/la-vega-se-prepara-para-recibir-una-nueva-edicion-del-festival-de-tunas/' },
    ],
  },
};

export const historiaDe = (slug: string): HistoriaMunicipio | null => HISTORIAS[slug] ?? null;

/** La historia en el idioma pedido (el inglés vive en lib/historia-en.ts, en el mismo orden). */
export function historiaEn(h: HistoriaMunicipio, idioma: Idioma): HistoriaMunicipio {
  const en = idioma === 'en' ? HISTORIAS_EN[h.slug] : undefined;
  if (!en) return h;
  return {
    ...h,
    apodo: en.apodo,
    fundacion: en.fundacion,
    pueblo: en.pueblo,
    relato: en.relato,
    linea: h.linea.map((x, i) => ({ ...x, ...(en.linea[i] ?? {}) })),
    curiosos: en.curiosos,
    fiestas: h.fiestas.map((f, i) => ({ ...f, ...(en.fiestas[i] ?? {}) })),
  };
}

/** Fechas especiales de Colombia que se repiten cada año en el mismo día. */
export const FECHAS_COLOMBIA: FechaEspecial[] = [
  { mes: 1, dia: 1, nombre: 'Año Nuevo', descripcion: 'Arranca el año: paseo de olla, río y piscina en tierra caliente.' },
  { mes: 5, dia: 1, nombre: 'Día del Trabajo', descripcion: 'Festivo nacional.' },
  { mes: 7, dia: 20, nombre: 'Día de la Independencia', descripcion: 'Grito de Independencia de 1810: banderas, desfiles y bandas.' },
  { mes: 8, dia: 7, nombre: 'Batalla de Boyacá', descripcion: 'Aniversario de la batalla de 1819 que selló la independencia.' },
  { mes: 12, dia: 7, nombre: 'Noche de Velitas', descripcion: 'Velas y faroles en calles y ventanas, la víspera de la Inmaculada Concepción.' },
  { mes: 12, dia: 8, nombre: 'Inmaculada Concepción', descripcion: 'Festivo nacional y comienzo de la temporada navideña.' },
  { mes: 12, dia: 16, dias: 9, nombre: 'Novena de Aguinaldos', descripcion: 'Del 16 al 24 de diciembre: novena, villancicos y natilla con buñuelos.' },
  { mes: 12, dia: 25, nombre: 'Navidad', descripcion: 'Festivo nacional.' },
  { mes: 12, dia: 31, nombre: 'Fin de año', descripcion: 'Despedida del año con familia y amigos.' },
];

export interface FechaDelAnio extends FechaEspecial {
  /** 'colombia' o el slug del municipio. */
  ambito: string;
  inicio: string; // YYYY-MM-DD
  fin: string; // YYYY-MM-DD
}

const ymd = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);

/** Todas las fechas especiales de un año, ordenadas. */
export function fechasDelAnio(anio: number, idioma: Idioma = 'es'): FechaDelAnio[] {
  const lista: FechaDelAnio[] = [];
  const agregar = (f: FechaEspecial, ambito: string) =>
    lista.push({ ...f, ambito, inicio: ymd(anio, f.mes, f.dia), fin: ymd(anio, f.mes, f.dia + (f.dias ?? 1) - 1) });
  FECHAS_COLOMBIA.forEach((f, i) => agregar(idioma === 'en' ? { ...f, ...(FECHAS_COLOMBIA_EN[i] ?? {}) } : f, 'colombia'));
  Object.values(HISTORIAS).forEach((h) => historiaEn(h, idioma).fiestas.forEach((f) => agregar(f, h.slug)));
  return lista.sort((a, b) => a.inicio.localeCompare(b.inicio) || a.ambito.localeCompare(b.ambito));
}

/** Fechas especiales activas en un día (YYYY-MM-DD, hora de Colombia). Las aproximadas no activan el modo fiesta. */
export function fiestasDeHoy(hoy: string, idioma: Idioma = 'es'): FechaDelAnio[] {
  const anio = Number(hoy.slice(0, 4));
  return fechasDelAnio(anio, idioma).filter((f) => !f.aproximada && f.inicio <= hoy && hoy <= f.fin);
}

export const NOMBRE_AMBITO: Record<string, string> = { colombia: 'Colombia', villeta: 'Villeta', sasaima: 'Sasaima', 'la-vega': 'La Vega' };

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "22–25 de enero" o "enero (fecha aproximada)". */
export const fechaFiesta = (f: FechaEspecial, idioma: Idioma = 'es') => {
  const fin = f.dias && f.dias > 1 ? `–${f.dia + f.dias - 1}` : '';
  if (idioma === 'en') return f.aproximada ? `${MONTHS_EN[f.mes - 1]} (approximate date)` : `${MONTHS_EN[f.mes - 1]} ${f.dia}${fin}`;
  return f.aproximada ? `${MESES[f.mes - 1]} (fecha aproximada)` : `${f.dia}${fin} de ${MESES[f.mes - 1]}`;
};
