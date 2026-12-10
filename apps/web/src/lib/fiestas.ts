import type { Bilingue } from './historia';

/**
 * Calendario de fiestas: festivos de Colombia (Ley 51 de 1983, «Ley Emiliani»), fechas
 * especiales del país y celebraciones propias de cada municipio.
 *
 * Los festivos se calculan para cualquier año (Pascua con el algoritmo de Butcher y traslado
 * al lunes siguiente cuando la ley lo ordena). Las fiestas municipales con fecha variable se
 * muestran por mes y con la nota «fecha por confirmar»: no se inventan días exactos.
 */

export type Ambito = 'colombia' | 'villeta' | 'sasaima' | 'la-vega';
export type TipoFiesta = 'festivo' | 'celebracion' | 'municipal';

export interface Fiesta {
  /** Identificador estable (sirve para la vista previa: /?fiesta=<id>). */
  id: string;
  nombre: Bilingue;
  descripcion: Bilingue;
  ambito: Ambito;
  tipo: TipoFiesta;
  /** Día local AAAA-MM-DD. Para fechas por confirmar, el día 1 del mes. */
  fecha: string;
  /** Último día (fiestas de varios días), AAAA-MM-DD. */
  hasta?: string;
  /** false: se conoce el mes pero no el día exacto (se anuncia cada año). */
  confirmada: boolean;
  /** Colores (institucionales) de la decoración y de los fuegos artificiales. */
  colores: [string, string, string];
}

// Paleta institucional (naranja, selva, miel y lavanda del sitio) para guirnaldas y fuegos.
const NARANJA_SELVA: [string, string, string] = ['#f28c38', '#17403c', '#f2b93b'];
const SELVA_NARANJA: [string, string, string] = ['#2a645e', '#f28c38', '#ffd36b'];
const LAVANDA: [string, string, string] = ['#5f59b5', '#f28c38', '#ffe29a'];
const MIEL: [string, string, string] = ['#e0762a', '#f2b93b', '#ffe29a'];
const COLOMBIA = NARANJA_SELVA;
const NAVIDAD = SELVA_NARANJA;
const VELAS = MIEL;
const CAMPO = SELVA_NARANJA;
const AMOR = LAVANDA;
const FIESTA = NARANJA_SELVA;

const dos = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
const dia = (a: number, m: number, d: number) => new Date(Date.UTC(a, m - 1, d));
const masDias = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
/** Traslada al lunes siguiente si no cae en lunes (Ley 51 de 1983). */
const alLunes = (d: Date) => masDias(d, (8 - d.getUTCDay()) % 7);
/** n-ésimo día de la semana (0 = domingo) de un mes. */
const enesimo = (a: number, m: number, semana: number, n: number) => {
  const primero = dia(a, m, 1);
  return masDias(primero, ((semana - primero.getUTCDay() + 7) % 7) + (n - 1) * 7);
};
const ultimo = (a: number, m: number, semana: number) => {
  const fin = dia(a, m + 1, 0);
  return masDias(fin, -((fin.getUTCDay() - semana + 7) % 7));
};

/** Domingo de Pascua (algoritmo anónimo gregoriano / Butcher). */
export function pascua(a: number): Date {
  const x = a % 19, b = Math.floor(a / 100), c = a % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * x + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((x + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), diaMes = ((h + l - 7 * m + 114) % 31) + 1;
  return dia(a, mes, diaMes);
}

const f = (id: string, es: string, en: string, fecha: Date, tipo: TipoFiesta, colores: [string, string, string], dEs: string, dEn: string, ambito: Ambito = 'colombia'): Fiesta => ({
  id, nombre: { es, en }, descripcion: { es: dEs, en: dEn }, ambito, tipo, fecha: ymd(fecha), confirmada: true, colores,
});

/** Todas las fiestas de un año, ordenadas por fecha. */
export function fiestasDelAno(a: number): Fiesta[] {
  const p = pascua(a);
  const lista: Fiesta[] = [
    // Festivos nacionales (Ley 51 de 1983 y Ley 35 de 1939).
    f('ano-nuevo', 'Año Nuevo', 'New Year’s Day', dia(a, 1, 1), 'festivo', FIESTA, 'Festivo nacional. Bienvenido el año nuevo.', 'National holiday. Welcome to the new year.'),
    f('reyes', 'Día de los Reyes Magos', 'Epiphany', alLunes(dia(a, 1, 6)), 'festivo', NAVIDAD, 'Festivo nacional (se traslada al lunes).', 'National holiday (moved to Monday).'),
    f('san-jose', 'Día de San José', 'Saint Joseph’s Day', alLunes(dia(a, 3, 19)), 'festivo', CAMPO, 'Festivo nacional (se traslada al lunes).', 'National holiday (moved to Monday).'),
    f('jueves-santo', 'Jueves Santo', 'Maundy Thursday', masDias(p, -3), 'festivo', CAMPO, 'Semana Santa: procesiones y tradición en los pueblos.', 'Holy Week: processions and tradition in the towns.'),
    f('viernes-santo', 'Viernes Santo', 'Good Friday', masDias(p, -2), 'festivo', CAMPO, 'Semana Santa: festivo nacional.', 'Holy Week: national holiday.'),
    f('trabajo', 'Día del Trabajo', 'Labor Day', dia(a, 5, 1), 'festivo', FIESTA, 'Festivo nacional.', 'National holiday.'),
    f('ascension', 'Día de la Ascensión', 'Ascension Day', masDias(p, 43), 'festivo', CAMPO, 'Festivo nacional (lunes).', 'National holiday (Monday).'),
    f('corpus', 'Corpus Christi', 'Corpus Christi', masDias(p, 64), 'festivo', CAMPO, 'Festivo nacional (lunes).', 'National holiday (Monday).'),
    f('sagrado-corazon', 'Sagrado Corazón', 'Sacred Heart', masDias(p, 71), 'festivo', CAMPO, 'Festivo nacional (lunes).', 'National holiday (Monday).'),
    f('san-pedro', 'San Pedro y San Pablo', 'Saints Peter and Paul', alLunes(dia(a, 6, 29)), 'festivo', CAMPO, 'Festivo nacional (se traslada al lunes).', 'National holiday (moved to Monday).'),
    f('independencia', 'Día de la Independencia', 'Independence Day', dia(a, 7, 20), 'festivo', COLOMBIA, 'Grito de Independencia del 20 de julio de 1810.', 'The call for independence of 20 July 1810.'),
    f('boyaca', 'Batalla de Boyacá', 'Battle of Boyacá', dia(a, 8, 7), 'festivo', COLOMBIA, 'Victoria patriota del 7 de agosto de 1819.', 'The patriot victory of 7 August 1819.'),
    f('asuncion', 'La Asunción de la Virgen', 'Assumption Day', alLunes(dia(a, 8, 15)), 'festivo', CAMPO, 'Festivo nacional (se traslada al lunes).', 'National holiday (moved to Monday).'),
    f('diversidad', 'Día de la Diversidad Étnica y Cultural', 'Ethnic and Cultural Diversity Day', alLunes(dia(a, 10, 12)), 'festivo', FIESTA, 'Festivo nacional del 12 de octubre (se traslada al lunes).', 'The 12 October national holiday (moved to Monday).'),
    f('todos-santos', 'Día de Todos los Santos', 'All Saints’ Day', alLunes(dia(a, 11, 1)), 'festivo', CAMPO, 'Festivo nacional (se traslada al lunes).', 'National holiday (moved to Monday).'),
    f('cartagena', 'Independencia de Cartagena', 'Independence of Cartagena', alLunes(dia(a, 11, 11)), 'festivo', COLOMBIA, 'Festivo nacional (se traslada al lunes).', 'National holiday (moved to Monday).'),
    f('inmaculada', 'Día de la Inmaculada Concepción', 'Immaculate Conception', dia(a, 12, 8), 'festivo', VELAS, 'Festivo nacional.', 'National holiday.'),
    f('navidad', 'Navidad', 'Christmas Day', dia(a, 12, 25), 'festivo', NAVIDAD, 'Festivo nacional. ¡Feliz Navidad!', 'National holiday. Merry Christmas!'),

    // Fechas especiales (no festivas).
    f('dia-mujer', 'Día Internacional de la Mujer', 'International Women’s Day', dia(a, 3, 8), 'celebracion', AMOR, 'Un día para reconocer a las mujeres de nuestros pueblos.', 'A day to honor the women of our towns.'),
    f('dia-nino', 'Día del Niño', 'Children’s Day', ultimo(a, 4, 6), 'celebracion', FIESTA, 'Último sábado de abril: planes para celebrar en familia.', 'Last Saturday of April: family plans to celebrate.'),
    f('dia-madre', 'Día de la Madre', 'Mother’s Day', enesimo(a, 5, 0, 2), 'celebracion', AMOR, 'Segundo domingo de mayo.', 'Second Sunday of May.'),
    f('dia-campesino', 'Día del Campesino', 'Farmers’ Day', enesimo(a, 6, 0, 1), 'celebracion', CAMPO, 'Primer domingo de junio: homenaje a quienes cultivan el campo.', 'First Sunday of June: a tribute to those who work the land.'),
    f('dia-padre', 'Día del Padre', 'Father’s Day', enesimo(a, 6, 0, 3), 'celebracion', FIESTA, 'Tercer domingo de junio.', 'Third Sunday of June.'),
    f('amor-amistad', 'Amor y Amistad', 'Love and Friendship Day', enesimo(a, 9, 6, 3), 'celebracion', AMOR, 'Tercer sábado de septiembre.', 'Third Saturday of September.'),
    f('halloween', 'Día de los Niños (Halloween)', 'Halloween', dia(a, 10, 31), 'celebracion', LAVANDA, 'Disfraces y dulces en los parques.', 'Costumes and candy in the parks.'),
    f('velitas', 'Día de las Velitas', 'Day of the Little Candles', dia(a, 12, 7), 'celebracion', VELAS, 'La noche del 7 de diciembre se encienden velas y faroles: arranca la Navidad.', 'On the night of 7 December candles and lanterns are lit: Christmas begins.'),
    f('nochebuena', 'Nochebuena', 'Christmas Eve', dia(a, 12, 24), 'celebracion', NAVIDAD, 'Última noche de novena, cena y regalos.', 'Last night of the novena, dinner and gifts.'),
    f('fin-de-ano', 'Fin de Año', 'New Year’s Eve', dia(a, 12, 31), 'celebracion', FIESTA, 'Despedida del año con música y en familia.', 'Seeing the year out with music and family.'),

    // Municipios (fecha fija según sus reseñas históricas).
    f('villeta-fundacion', 'Aniversario de Villeta y San Miguel Arcángel', 'Villeta’s anniversary and Saint Michael’s Day', dia(a, 9, 29), 'municipal', CAMPO, `Villeta cumple ${a - 1551} años: fue fundada el 29 de septiembre de 1551, día de su patrono.`, `Villeta turns ${a - 1551}: it was founded on 29 September 1551, its patron saint’s day.`, 'villeta'),
    f('sasaima-fundacion', 'Aniversario de Sasaima', 'Sasaima’s anniversary', dia(a, 6, 3), 'municipal', CAMPO, `Sasaima cumple ${a - 1605} años: su fundación se ordenó el 3 de junio de 1605.`, `Sasaima turns ${a - 1605}: its founding was ordered on 3 June 1605.`, 'sasaima'),
    f('sasaima-patrono', 'San Nicolás de Tolentino', 'Saint Nicholas of Tolentino', dia(a, 9, 10), 'municipal', CAMPO, 'Día del patrono de Sasaima en el santoral católico.', 'Feast day of Sasaima’s patron saint in the Catholic calendar.', 'sasaima'),
    f('la-vega-fundacion', 'Aniversario de La Vega', 'La Vega’s anniversary', dia(a, 6, 12), 'municipal', FIESTA, `La Vega cumple ${a - 1605} años: fue fundada el 12 de junio de 1605.`, `La Vega turns ${a - 1605}: it was founded on 12 June 1605.`, 'la-vega'),
    { ...f('la-vega-carmen', 'Fiesta de la Virgen del Carmen', 'Our Lady of Mount Carmel festival', dia(a, 7, 15), 'municipal', SELVA_NARANJA, 'Caravana desde la vereda El Chuscal, eucaristías, verbenas y bendición de vehículos.', 'A vehicle caravan from El Chuscal, Masses, street parties and the blessing of vehicles.', 'la-vega'), hasta: ymd(dia(a, 7, 16)) },
  ];

  // Municipios: fiestas con fecha variable (se publica cada año). Se muestran por mes.
  const porMes = (id: string, es: string, en: string, mes: number, ambito: Ambito, dEs: string, dEn: string): Fiesta => ({
    id, nombre: { es, en }, descripcion: { es: dEs, en: dEn }, ambito, tipo: 'municipal', fecha: ymd(dia(a, mes, 1)), confirmada: false, colores: FIESTA,
  });
  lista.push(
    porMes('villeta-panela', 'Festival Turístico y Reinado Nacional de la Panela', 'National Panela Festival and Pageant', 1, 'villeta', 'Desde 1977, cada enero. En 2026 fue del 22 al 25 de enero.', 'Every January since 1977. In 2026 it ran from 22 to 25 January.'),
    porMes('villeta-bandas', 'Festival Departamental de Bandas', 'Departmental Band Festival', 8, 'villeta', 'Bandas de música de Cundinamarca en agosto.', 'Cundinamarca’s music bands, in August.'),
    porMes('la-vega-tunas', 'Festival Departamental de Tunas', 'Departmental Tuna Festival', 6, 'la-vega', 'Tunas universitarias del país e invitadas del exterior, en el mes del cumpleaños del municipio.', 'University tunas from all over the country and abroad, in the town’s birthday month.'),
    porMes('la-vega-bandas', 'Concurso Nacional de Bandas Juveniles', 'National Youth Band Contest', 10, 'la-vega', 'Bandas juveniles de todo el país, en octubre.', 'Youth bands from all over Colombia, in October.'),
  );
  return lista.sort((x, y) => x.fecha.localeCompare(y.fecha));
}

/** Fecha de hoy en Bogotá (AAAA-MM-DD). */
export function hoyBogota(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}

/** Fiestas desde una fecha (incluida) durante `dias` días. Las de fecha por confirmar entran si su mes aún no termina. */
export function proximasFiestas(desde: string, dias = 365): Fiesta[] {
  const a = Number(desde.slice(0, 4));
  const fin = ymd(masDias(dia(a, Number(desde.slice(5, 7)), Number(desde.slice(8, 10))), dias));
  const mesActual = desde.slice(0, 7);
  return [...fiestasDelAno(a), ...fiestasDelAno(a + 1)].filter((x) => {
    if (!x.confirmada) return x.fecha.slice(0, 7) >= mesActual && x.fecha <= fin;
    return (x.hasta ?? x.fecha) >= desde && x.fecha <= fin;
  });
}

const PRIORIDAD: Record<TipoFiesta, number> = { municipal: 0, festivo: 1, celebracion: 2 };

/** Fiesta que se celebra hoy (solo fechas confirmadas). Prioriza lo municipal sobre lo nacional. */
export function fiestaDeHoy(hoy: string): Fiesta | null {
  const a = Number(hoy.slice(0, 4));
  const deHoy = fiestasDelAno(a).filter((x) => x.confirmada && x.fecha <= hoy && (x.hasta ?? x.fecha) >= hoy);
  return deHoy.sort((x, y) => PRIORIDAD[x.tipo] - PRIORIDAD[y.tipo])[0] ?? null;
}

/** Busca una fiesta por id en el año de `hoy` (para la vista previa /?fiesta=id). */
export function fiestaPorId(id: string, hoy: string): Fiesta | null {
  return fiestasDelAno(Number(hoy.slice(0, 4))).find((x) => x.id === id && x.confirmada) ?? null;
}

export const NOMBRE_AMBITO: Record<Ambito, string> = { colombia: 'Colombia', villeta: 'Villeta', sasaima: 'Sasaima', 'la-vega': 'La Vega' };
