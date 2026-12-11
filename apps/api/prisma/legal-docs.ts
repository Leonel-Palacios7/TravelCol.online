/**
 * Documentos legales versionados (BORRADORES). Redactados con base en la normativa colombiana
 * vigente consultada el 8-dic-2026; deben ser revisados por un abogado en Colombia antes del
 * lanzamiento. Cada cambio de fondo crea una versión nueva: las aceptaciones de los usuarios
 * quedan ligadas a la versión que aceptaron.
 *
 * Fuentes principales: Constitución Política (arts. 15, 20, 44, 78 y 333), Ley 300 de 1996 y
 * Ley 2068 de 2020 (turismo; art. 38 obligaciones de plataformas), Ley 1480 de 2011 (Estatuto
 * del Consumidor; arts. 23, 26, 33, 37, 47, 50 y 51), Decreto 1074 de 2015 cap. 51 (Decreto 587
 * de 2016, reversión del pago), Ley 527 de 1999 (comercio electrónico), Ley 1581 de 2012 y
 * Decreto 1074 de 2015 cap. 25 (datos personales), Ley 1266 de 2008, Ley 2300 de 2023 (contacto
 * comercial), Ley 679 de 2001 y Ley 1336 de 2009 (prevención ESCNNA), Ley 1098 de 2006.
 */

export const LEGAL_VERSION = '0.2-borrador';
export const LEGAL_PUBLISHED_AT = new Date('2026-12-08T05:00:00Z');

const AVISO =
  '**BORRADOR — pendiente de revisión jurídica.** Este texto fue preparado con base en la normativa colombiana vigente, pero no constituye asesoría legal. Debe ser revisado y aprobado por un abogado en Colombia antes del lanzamiento. Los datos de razón social, NIT, domicilio y RNT de TravelCol se completarán antes de operar.\n\n';

const ESCNNA =
  'TravelCol rechaza toda forma de explotación sexual comercial de niños, niñas y adolescentes (ESCNNA). En cumplimiento de las Leyes 679 de 2001, 1336 de 2009 y 2068 de 2020, advertimos que **la explotación y el abuso sexual de menores de edad en Colombia son sancionados penal y administrativamente**. Los hospedajes publicados no pueden recibir menores de edad sin la compañía o autorización de al menos uno de sus padres o representante legal (art. 33, Ley 2068 de 2020). Si conoces un caso, denúncialo a la Línea 141 del ICBF, a la Policía (123) o en el portal de la Fiscalía.';

export const legalDocs = [
  {
    type: 'TERMS' as const,
    title: 'Términos y condiciones de uso',
    content:
      AVISO +
      `## 1. Quiénes somos y qué hacemos
TravelCol.online («TravelCol») es una plataforma electrónica de servicios turísticos en los términos del artículo 3, numeral 8, de la Ley 2068 de 2020: permite a los viajeros encontrar, contactar, reservar y pagar experiencias y hospedajes prestados por terceros en Villeta, Sasaima y La Vega (Cundinamarca), y publica un directorio de comercios locales.

- **Experiencias y hospedajes:** los presta el anfitrión o el hotel identificado en cada ficha, con su número de Registro Nacional de Turismo (RNT) cuando la ley lo exige. TravelCol actúa como intermediario y recaudador del pago.
- **Directorio de comercios:** es un espacio de publicidad para negocios locales que pagan una mensualidad. Las compras que hagas en esos negocios se pactan directamente con ellos.

Estos términos se rigen por la ley colombiana, en especial la Ley 1480 de 2011 (Estatuto del Consumidor), la Ley 527 de 1999 (comercio electrónico) y la Ley 2068 de 2020 (turismo). Al crear tu cuenta y marcar la casilla de aceptación manifiestas tu consentimiento por medios electrónicos, que tiene plena validez (Ley 527 de 1999).

## 2. Tu cuenta
- Debes ser mayor de 18 años para crear una cuenta y reservar. Los menores pueden participar en experiencias solo acompañados por un adulto responsable.
- Eres responsable de la veracidad de tus datos y de mantener segura tu contraseña. Puedes activar la verificación en dos pasos desde **Mi cuenta › Seguridad**.
- Podemos suspender cuentas que suplanten identidades, cometan fraude o incumplan estos términos, informándote la razón.

## 3. Información que te garantizamos antes de pagar
En cumplimiento de los artículos 23, 26 y 50 de la Ley 1480 de 2011 y del artículo 38 de la Ley 2068 de 2020, cada ficha muestra antes del pago:
- Identidad del prestador, su RNT (cuando aplica) y su municipio.
- Descripción del servicio, qué incluye y qué no, duración, punto de encuentro y requisitos.
- **Precio total en pesos colombianos con impuestos incluidos.** El precio que ves es el que pagas: no agregamos cargos ocultos.
- La política de cancelación que aplica a esa reserva.
- Si hay una oferta, su porcentaje de descuento, el precio antes y después, y la fecha en que termina.

## 4. Reservas y pagos
- La reserva se confirma solo cuando la pasarela Wompi aprueba el pago y nuestro sistema lo verifica directamente con ella. Recibirás la confirmación por correo y en tu cuenta.
- Aceptamos los medios de pago que habilita Wompi: tarjetas débito y crédito, PSE, Nequi, Daviplata, Botón Bancolombia y Bre-B, según disponibilidad. Detalles en [Medios de pago](/legal/medios-de-pago).
- TravelCol no almacena números de tarjeta, códigos de seguridad ni claves bancarias.
- Conservamos el registro de cada transacción y te entregamos un comprobante (art. 50, Ley 1480 de 2011).

## 5. Ofertas y descuentos
Toda oferta indica su vigencia. Si un anfitrión no indica la fecha de fin, la oferta se mantiene hasta que se retire públicamente por el mismo medio (art. 33, Ley 1480 de 2011). El descuento se aplica al precio cobrado en el momento del pago; no aplica a reservas ya pagadas.

## 6. Cancelaciones, retracto y reversión del pago
- **Política de cancelación:** cada experiencia y hospedaje muestra la suya (flexible, moderada o estricta) antes del pago. Aplica la vigente al reservar. Consulta la [política de cancelación y reembolsos](/legal/cancelaciones).
- **Derecho de retracto:** las compras por medios electrónicos tienen el derecho de retracto del artículo 47 de la Ley 1480 de 2011, en los términos y con las excepciones que fija la ley. El dinero se devuelve dentro de los 30 días calendario siguientes al ejercicio del derecho.
- **Reversión del pago:** si fuiste víctima de fraude, no solicitaste la operación, el servicio no se prestó o no corresponde a lo ofrecido, puedes pedir la reversión del pago dentro de los 5 días hábiles siguientes a enterarte (art. 51, Ley 1480 de 2011 y Decreto 1074 de 2015, cap. 51).

## 7. Responsabilidades
- El prestador responde por la prestación del servicio, su calidad, idoneidad y seguridad (arts. 6 y 10, Ley 1480 de 2011).
- TravelCol responde por la información que publica, por el recaudo y devolución de los pagos que procesa y, conforme al artículo 39 de la Ley 2068 de 2020, por la publicidad engañosa de prestadores sin RNT activo a los que permita usar la plataforma.
- TravelCol verifica la documentación de anfitriones y negocios (RUT, Cámara de Comercio, RNT). El sello «Verificado» indica que la revisamos; no es una garantía sobre el servicio.
- Debes seguir las indicaciones de seguridad del prestador, especialmente en actividades de aventura y de naturaleza.

## 8. Reseñas y contenido
Solo quien vivió la experiencia o se hospedó puede reseñar. No publiques datos personales de terceros, contenido ofensivo o falso. Podemos ocultar reseñas que incumplan estas reglas, informando la razón.

## 9. Protección de niños, niñas y adolescentes
${ESCNNA}

## 10. PQR y solución de controversias
Radica peticiones, quejas y reclamos en [Contacto y PQR](/contacto); recibes un número de radicado y respuesta dentro de los 15 días hábiles siguientes. Si no quedas satisfecho, puedes acudir a la Superintendencia de Industria y Comercio (SIC), autoridad de protección al consumidor, o a la plataforma SIC Facilita.

## 11. Cambios a estos términos
Publicaremos cada versión con su fecha de vigencia. Si un cambio afecta tus derechos, te pediremos aceptarlo de nuevo. Las reservas ya pagadas se rigen por la versión vigente al pagar.`,
  },
  {
    type: 'PRIVACY' as const,
    title: 'Política de tratamiento de datos personales',
    content:
      AVISO +
      `## 1. Marco legal
Esta política desarrolla el derecho fundamental al habeas data (art. 15 de la Constitución Política), la Ley Estatutaria 1581 de 2012 y el Decreto 1074 de 2015, capítulo 25 (antes Decreto 1377 de 2013). La autoridad de control es la Superintendencia de Industria y Comercio (SIC), Delegatura para la Protección de Datos Personales.

## 2. Responsable del tratamiento
TravelCol.online (razón social, NIT, domicilio y teléfono por completar antes del lanzamiento). Correo de contacto para datos personales: el que aparece en [Contacto](/contacto), opción «Datos personales».

## 3. Datos que recolectamos
- **Identificación y contacto:** nombre, correo, teléfono, documento cuando el prestador lo exige.
- **Reservas y pagos:** experiencias, fechas, número de personas, referencias de pago y estado. **No** guardamos números de tarjeta, códigos de seguridad ni claves bancarias: el pago se hace en el entorno de Wompi.
- **Navegación y seguridad:** registros de acceso, dirección IP y eventos de seguridad, para prevenir fraude.
- **Anfitriones y negocios:** RUT, Cámara de Comercio, RNT, cuenta para liquidaciones y documentos de verificación.
- **Datos sensibles:** no los pedimos. Si informas una condición de salud para una actividad, es voluntario y solo se comparte con el prestador.
- **Menores de edad:** no creamos cuentas de menores. Los datos de un menor acompañante solo se tratan con autorización de su representante y respetando su interés superior (art. 44 de la Constitución, Ley 1098 de 2006).

## 4. Finalidades
1. Crear y administrar tu cuenta.
2. Gestionar reservas, pagos, reembolsos y liquidaciones.
3. Compartir con el prestador los datos necesarios para atenderte.
4. Atender PQR y obligaciones legales, contables y tributarias.
5. Prevenir fraude y proteger la seguridad de la plataforma.
6. **Solo si lo autorizas:** enviarte ofertas y novedades. Puedes retirar esta autorización cuando quieras.

## 5. Tus derechos (art. 8, Ley 1581 de 2012)
Conocer, actualizar y rectificar tus datos; pedir prueba de tu autorización; ser informado del uso que se les da; presentar quejas ante la SIC; revocar la autorización o pedir la supresión cuando no exista un deber legal de conservarlos; y acceder gratis a tus datos. Desde **Mi cuenta** puedes descargar tus datos y solicitar su supresión.

## 6. Cómo ejercerlos y plazos
- **Consultas:** se responden en máximo 10 días hábiles, prorrogables 5 días hábiles más.
- **Reclamos:** se responden en máximo 15 días hábiles, prorrogables 8 días hábiles más (arts. 14 y 15, Ley 1581 de 2012).

## 7. Encargados y transferencias
Compartimos datos solo con encargados que nos prestan servicios (pasarela de pagos Wompi, alojamiento en la nube, envío de correos), bajo contratos que los obligan a protegerlos. Si un proveedor de nube está fuera de Colombia, verificamos que el país ofrezca un nivel adecuado de protección o que exista un contrato de transmisión conforme a la ley.

## 8. Comunicaciones comerciales
Solo te escribimos con fines comerciales si lo autorizaste, y respetamos la Ley 2300 de 2023: de lunes a viernes de 7:00 a. m. a 7:00 p. m. y sábados de 8:00 a. m. a 3:00 p. m., nunca domingos ni festivos, y máximo una vez por semana por el mismo canal.

## 9. Seguridad
Contraseñas cifradas con algoritmos robustos, verificación en dos pasos, conexiones cifradas (HTTPS), control de acceso por roles, registro de auditoría y revisión de contraseñas filtradas. Ante un incidente que afecte tus datos, lo informaremos a la SIC y a ti conforme a la ley.

## 10. Conservación
Los registros contables y de transacciones se conservan por el término que exige la ley (10 años para libros y soportes contables, art. 28 de la Ley 962 de 2005). Los demás datos se suprimen cuando dejan de ser necesarios o cuando lo pidas.

## 11. Vigencia
Esta versión rige desde su publicación. Cuando la base de datos cumpla las condiciones del Decreto 1074 de 2015, se inscribirá en el Registro Nacional de Bases de Datos (RNBD) de la SIC.`,
  },
  {
    type: 'CANCELLATION' as const,
    title: 'Política de cancelación y reembolsos',
    content:
      AVISO +
      `Esta política aplica a experiencias y hospedajes reservados y pagados en TravelCol. La política de cada reserva se muestra **antes de pagar** (art. 38, num. 3, Ley 2068 de 2020) y queda guardada con la reserva: si el prestador la cambia después, no te afecta.

## Las tres políticas
| Política | Reembolso del 100 % | Reembolso del 50 % | Sin reembolso |
|---|---|---|---|
| **Flexible** | Hasta 24 horas antes | — | Menos de 24 horas |
| **Moderada** | 72 horas o más antes | Entre 72 y 24 horas | Menos de 24 horas |
| **Estricta** | — | 7 días o más antes | Menos de 7 días |

Para hospedaje, las horas se cuentan hasta las 3:00 p. m. (hora de Colombia) del día de llegada.

## Cancelación por el prestador o por fuerza mayor
- Si el anfitrión u hotel cancela, recibes el **100 %**.
- Si la actividad no puede hacerse por condiciones climáticas, de orden público o de seguridad, el prestador te ofrecerá otra fecha o el reembolso del 100 %, a tu elección.

## Derecho de retracto (Ley 1480 de 2011, art. 47)
Las compras por medios electrónicos tienen derecho de retracto dentro de los 5 días hábiles siguientes, en los términos y con las excepciones que fija la ley y la Superintendencia de Industria y Comercio. Cuando proceda, devolvemos el dinero sin descuentos dentro de los 30 días calendario siguientes. Si el retracto no procede (por ejemplo, porque el servicio ya comenzó con tu acuerdo), aplicará la política de cancelación de tu reserva.

## Reversión del pago (Ley 1480 de 2011, art. 51)
Si el pago fue fraudulento, no lo autorizaste, el servicio no se prestó o no corresponde a lo ofrecido:
1. Presenta la queja en [Contacto y PQR](/contacto) dentro de los **5 días hábiles** siguientes a enterarte, indicando la causal, el valor y el medio de pago.
2. Avisa en el mismo plazo al emisor de tu medio de pago (banco, Nequi, Daviplata…), con la constancia de tu queja.
3. El emisor tiene **15 días hábiles** para hacer efectiva la reversión.

## Cómo y cuándo recibes el dinero
- Cancelas desde **Mi cuenta › Reservas** u **Hospedajes**; el sistema te muestra cuánto se devuelve antes de confirmar.
- El reembolso se hace por el mismo medio de pago o por transferencia a una cuenta a tu nombre, y queda registrado con su referencia.
- Los tiempos de abono dependen de tu banco o billetera; los de tarjeta de crédito pueden reflejarse en el siguiente extracto.

## Garantía de servicio
Si el servicio no corresponde a lo publicado, tienes derecho a que se preste nuevamente o a la devolución del dinero (art. 11, Ley 1480 de 2011). Repórtalo por PQR dentro de las 48 horas siguientes con fotos o evidencias para tramitarlo más rápido.`,
  },
  {
    type: 'PROVIDER_TERMS' as const,
    title: 'Condiciones para anfitriones y negocios',
    content:
      AVISO +
      `## 1. Requisitos para publicar
- **Experiencias y hospedajes:** inscripción activa en el Registro Nacional de Turismo (RNT) antes de prestar el servicio (art. 3, num. 7, Ley 2068 de 2020), RUT y, cuando aplique, certificado de Cámara de Comercio. TravelCol no publica, y retira, ofertas de prestadores sin RNT activo (art. 38, num. 4).
- **Comercios del directorio:** RUT y, cuando aplique, Cámara de Comercio. Las licoreras y bares venden solo a mayores de edad.
- Debes cumplir las normas técnicas sectoriales de turismo sostenible y de seguridad que apliquen a tu actividad (por ejemplo, las de turismo de aventura).

## 2. Obligaciones de información
Publica información veraz y suficiente: qué incluye, precio total con impuestos, horarios, requisitos y riesgos. La publicidad engañosa se sanciona (arts. 29 y 30, Ley 1480 de 2011).

## 3. Prevención de la explotación sexual de menores
Como prestador debes adherirte al código de conducta contra la ESCNNA para mantener tu RNT (Ley 1336 de 2009) y, si eres hotel, incluir en tus contratos la cláusula de advertencia del artículo 17 de la Ley 679 de 2001.
${ESCNNA}

## 4. Cobros, comisión y liquidaciones
- **Experiencias:** TravelCol cobra una comisión sobre cada reserva confirmada, informada en tu panel y en cada transacción. Liquidamos el neto (ventas menos comisión y reembolsos) por transferencia.
- **Hospedaje:** comisión del 8 % sobre lo que el hotel conserva de cada reserva, igual en todos los planes. Liquidamos ese valor menos la comisión y el costo de la pasarela de pagos.
- **Mensualidad del directorio:** se factura cada mes. Tras 5 días de gracia sin pago, el negocio se oculta hasta ponerse al día; al pagar se reactiva.
- La contribución parafiscal para la promoción del turismo (Ley 2068 de 2020, arts. 34 a 36) y tus impuestos son tu responsabilidad como prestador.

## 5. Garantías que te damos
- Sin permanencia mínima: puedes cancelar tu plan cuando quieras.
- Pagos protegidos: el viajero paga por adelantado y te liquidamos según lo pactado.
- Soporte por PQR y verificación gratuita de documentos.

## 6. Datos de los viajeros
Solo puedes usar los datos que recibes para prestar el servicio reservado. No los uses para fines comerciales sin autorización del titular (Ley 1581 de 2012).`,
  },
];
