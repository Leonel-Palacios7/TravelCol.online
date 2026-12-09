/**
 * Documentos legales de TravelCol.online (versión 0.2-borrador, diciembre de 2026).
 *
 * Redactados con base en la Constitución Política y las normas colombianas vigentes que se
 * citan en cada documento. Siguen siendo BORRADORES: un abogado debe revisarlos y completar
 * los datos de identificación de la empresa (razón social, NIT, domicilio, RNT) antes del
 * lanzamiento. Ver docs/cumplimiento.md.
 */
export const LEGAL_VERSION = '0.2-borrador';
export const LEGAL_PUBLISHED_AT = new Date('2026-12-08T05:00:00Z');

const AVISO =
  '> **Borrador pendiente de revisión jurídica.** Este documento se redactó a partir de la normativa colombiana vigente, pero no reemplaza la asesoría de un abogado. Los datos marcados como [por definir] se completarán antes del lanzamiento.\n\n';

const IDENTIFICACION =
  '## Quiénes somos\n' +
  '**TravelCol.online** es una plataforma digital que conecta a viajeros con anfitriones y operadores de experiencias turísticas y con el comercio local de Villeta, Sasaima y La Vega (Cundinamarca, Colombia).\n\n' +
  '- Razón social: [por definir]\n' +
  '- NIT: [por definir]\n' +
  '- Domicilio: [por definir], Cundinamarca, Colombia\n' +
  '- Registro Nacional de Turismo (RNT) de la plataforma: [por definir]\n' +
  '- Correo de contacto: leovanx5@gmail.com\n' +
  '- Canal de PQR: formulario de contacto en /contacto, con número de radicado\n\n';

const terminos =
  AVISO +
  IDENTIFICACION +
  '## 1. Objeto y aceptación\n' +
  'Estos términos regulan el uso del sitio y de los servicios de TravelCol.online. Al crear una cuenta, reservar una experiencia, publicar un negocio o usar el sitio aceptas estos términos, que se celebran por medios electrónicos con plena validez jurídica (Ley 527 de 1999). Guardamos la versión aceptada, la fecha y la hora de tu aceptación.\n\n' +
  '## 2. Marco legal que aplica\n' +
  '- **Constitución Política de Colombia**: artículo 15 (intimidad y habeas data), artículo 20 (información veraz), artículo 44 (derechos de niñas, niños y adolescentes), artículo 52 (derecho a la recreación y al aprovechamiento del tiempo libre), artículo 78 (calidad de bienes y servicios y protección del consumidor) y artículo 333 (libertad de empresa dentro del bien común).\n' +
  '- **Turismo**: Ley 300 de 1996 (Ley General de Turismo), Ley 1558 de 2012, Ley 2068 de 2020 y Decreto 1074 de 2015 (Decreto Único Reglamentario del Sector Comercio, Industria y Turismo), con el Decreto 1836 de 2021 sobre plataformas electrónicas o digitales de servicios turísticos.\n' +
  '- **Consumidor**: Ley 1480 de 2011 (Estatuto del Consumidor), en especial sus reglas de comercio electrónico (artículos 49 a 54).\n' +
  '- **Datos personales**: Ley 1581 de 2012 y Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015).\n' +
  '- **Protección de la niñez**: Ley 679 de 2001 y Ley 1336 de 2009.\n\n' +
  '## 3. Nuestro papel como plataforma\n' +
  'TravelCol actúa como **intermediario**: publica la oferta, recibe el pago a través de la pasarela Wompi y lo liquida al anfitrión. Cada experiencia la presta el anfitrión identificado en su ficha, que es responsable de su ejecución, su seguridad y sus permisos. TravelCol responde por la información que publica, por el funcionamiento de la plataforma, por el manejo del pago y por la atención de tus PQR. Cuando el anfitrión incumple, te ayudamos a gestionar el reembolso conforme a la política de cancelación y a la ley.\n\n' +
  '## 4. Anfitriones verificados\n' +
  'Antes de publicar, revisamos la documentación del anfitrión: identificación, RUT y, cuando la actividad lo exige, el **Registro Nacional de Turismo (RNT) vigente**. Como plataforma digital de servicios turísticos, exhibimos el número de RNT del prestador y retiramos la publicación cuando no lo tiene o cuando las autoridades informan una irregularidad (Ley 2068 de 2020, artículo 38, y Decreto 1836 de 2021).\n\n' +
  '## 5. Información y precio\n' +
  'Cada ficha muestra antes del pago: quién presta el servicio, qué incluye y qué no, duración, punto de encuentro, requisitos, edad mínima, política de cancelación y el **precio total en pesos colombianos**. El precio se calcula en nuestro servidor; lo que ves antes de pagar es lo que se cobra (Ley 1480 de 2011, artículos 23, 26 y 50).\n\n' +
  '## 6. Descuentos y ofertas\n' +
  'Los descuentos los define el anfitrión, indican su porcentaje y, si la tienen, su fecha de cierre. El precio tachado es el precio normal de la experiencia. Una oferta nunca reduce tus derechos de cancelación, retracto o reversión.\n\n' +
  '## 7. Reservas y pagos\n' +
  '- La reserva aparta tus cupos por unos minutos mientras pagas. Si el pago no se completa a tiempo, los cupos se liberan.\n' +
  '- La reserva queda **confirmada solo cuando Wompi aprueba el pago** y nuestro sistema lo verifica.\n' +
  '- Medios aceptados: tarjetas débito y crédito, PSE, Nequi y Daviplata. Ver la página "Medios de pago".\n' +
  '- TravelCol **no recibe ni almacena** números de tarjeta, códigos de seguridad ni claves bancarias.\n\n' +
  '## 8. Cancelación, retracto y reversión\n' +
  'Las cancelaciones se rigen por la política de cada experiencia (flexible, moderada o estricta), que ves antes de pagar. Además conservas los derechos de la Ley 1480 de 2011: retracto en ventas a distancia (artículo 47) y reversión del pago en comercio electrónico (artículo 51). Los detalles están en la "Política de cancelación y reembolsos".\n\n' +
  '## 9. Obligaciones del viajero\n' +
  '- Dar datos veraces y mantener segura tu cuenta.\n' +
  '- Cumplir los requisitos de cada experiencia (edad, salud, equipo, horario).\n' +
  '- Respetar a las comunidades, la naturaleza y el patrimonio. Está prohibido extraer flora, fauna o material arqueológico.\n' +
  '- Escribir reseñas honestas, sin insultos ni datos personales de terceros.\n\n' +
  '## 10. Reseñas\n' +
  'Solo puede reseñar una experiencia quien completó una reserva pagada. No borramos reseñas negativas por ser negativas; sí retiramos las que son falsas, ofensivas o violan derechos de terceros.\n\n' +
  '## 11. Cero tolerancia con la explotación sexual\n' +
  'TravelCol rechaza la explotación y el abuso sexual de niñas, niños y adolescentes en el turismo (Ley 679 de 2001 y Ley 1336 de 2009). Cerramos de inmediato cualquier cuenta relacionada y la reportamos a las autoridades. Denuncia en la **Línea 141 del ICBF** o la **Línea 018000 918080**.\n\n' +
  '## 12. Propiedad intelectual\n' +
  'La marca, el diseño y el código de TravelCol son de su titular. Las fotos y textos de cada ficha pertenecen a su autor, que autoriza su uso en la plataforma. Las fotografías de Unsplash se usan bajo su licencia y se acreditan en "Créditos de fotografías".\n\n' +
  '## 13. Limitación de responsabilidad\n' +
  'TravelCol no responde por hechos de fuerza mayor o caso fortuito (clima, cierres de vías, decisiones de autoridades), ni por servicios contratados fuera de la plataforma. Esto no limita las garantías que la ley te reconoce como consumidor, que son irrenunciables (Ley 1480 de 2011, artículo 4).\n\n' +
  '## 14. PQR y solución de conflictos\n' +
  'Radica tu petición, queja o reclamo en /contacto; recibirás un número de radicado y respuesta en un máximo de 15 días hábiles. Si no quedas satisfecho, puedes acudir a la **Superintendencia de Industria y Comercio (SIC)**, autoridad de protección al consumidor, o usar la plataforma SIC Facilita.\n\n' +
  '## 15. Cambios a estos términos\n' +
  'Publicaremos cada nueva versión con su fecha. Los cambios no afectan reservas ya pagadas, que se rigen por la versión vigente al momento de reservar.\n\n' +
  '## 16. Ley aplicable\n' +
  'Estos términos se rigen por las leyes de la República de Colombia.';

const privacidad =
  AVISO +
  '## Responsable del tratamiento\n' +
  'TravelCol.online, razón social y NIT [por definir], con domicilio en [por definir], Cundinamarca. Correo para asuntos de datos personales: leovanx5@gmail.com. Formulario: /contacto, tipo "Datos personales".\n\n' +
  '## Marco legal\n' +
  'Esta política desarrolla el **artículo 15 de la Constitución Política** (derecho a la intimidad y a conocer, actualizar y rectificar la información recogida sobre las personas), la **Ley Estatutaria 1581 de 2012** y el **Decreto 1377 de 2013**, compilado en el Decreto 1074 de 2015. La autoridad de control es la Superintendencia de Industria y Comercio (SIC).\n\n' +
  '## Principios que seguimos\n' +
  'Legalidad, finalidad, libertad, veracidad o calidad, transparencia, acceso y circulación restringida, seguridad y confidencialidad (Ley 1581 de 2012, artículo 4).\n\n' +
  '## Qué datos tratamos\n' +
  '- **Cuenta**: nombre, correo, teléfono y contraseña (guardada solo como hash).\n' +
  '- **Reservas**: experiencia, fecha, participantes, teléfono de contacto y notas que nos des.\n' +
  '- **Pagos**: referencia, estado y medio de pago que reporta Wompi. **No** recibimos números de tarjeta ni claves bancarias.\n' +
  '- **Anfitriones y negocios**: documento, RUT, RNT, datos del negocio y cuenta para liquidaciones.\n' +
  '- **Uso del sitio**: registros técnicos de seguridad (dirección IP en hash, fecha, acción).\n\n' +
  '## Finalidades\n' +
  '1. Crear y administrar tu cuenta.\n' +
  '2. Gestionar reservas, pagos, reembolsos y liquidaciones.\n' +
  '3. Enviarte información de tus reservas (confirmaciones, cambios, recordatorios).\n' +
  '4. Verificar la identidad y los documentos de anfitriones y negocios.\n' +
  '5. Atender peticiones, quejas, reclamos y solicitudes de datos personales.\n' +
  '6. Prevenir fraude y proteger la seguridad de la plataforma.\n' +
  '7. Cumplir obligaciones legales, contables y tributarias.\n' +
  '8. Solo si lo autorizas: enviarte novedades y ofertas. Puedes retirar esta autorización cuando quieras.\n\n' +
  '## Autorización\n' +
  'Pedimos tu autorización previa, expresa e informada al registrarte y guardamos prueba de ella (versión del documento, fecha y hora). No la necesitamos en los casos del artículo 10 de la Ley 1581 de 2012, por ejemplo cuando lo ordena una autoridad o para datos de naturaleza pública.\n\n' +
  '## Datos de niñas, niños y adolescentes\n' +
  'Solo los tratamos cuando un adulto los registra como participantes de una reserva, respetando su interés superior y sus derechos fundamentales (Constitución, artículo 44, y Ley 1581 de 2012, artículo 7).\n\n' +
  '## Datos sensibles\n' +
  'No te pediremos datos sensibles. Si una experiencia requiere información de salud (por ejemplo, para un vuelo en parapente), es opcional y solo la ve el anfitrión para tu seguridad.\n\n' +
  '## Tus derechos (artículo 8 de la Ley 1581 de 2012)\n' +
  '- Conocer, actualizar y rectificar tus datos.\n' +
  '- Pedir prueba de la autorización que nos diste.\n' +
  '- Saber qué uso le hemos dado a tus datos.\n' +
  '- Presentar quejas ante la SIC.\n' +
  '- Revocar la autorización y pedir la supresión de tus datos cuando no exista un deber legal de conservarlos.\n' +
  '- Acceder gratis a tus datos al menos una vez al mes.\n\n' +
  '## Cómo ejercerlos y en qué plazos\n' +
  '- **Consultas**: respuesta en máximo **10 días hábiles**, prorrogables hasta 5 días hábiles más si te avisamos el motivo (artículo 14).\n' +
  '- **Reclamos** (corrección, actualización, supresión o incumplimiento): respuesta en máximo **15 días hábiles**, prorrogables hasta 8 días hábiles más (artículo 15).\n' +
  '- Desde tu cuenta puedes editar tu perfil, descargar tus datos y solicitar la supresión.\n' +
  '- Antes de acudir a la SIC debes agotar el trámite de consulta o reclamo con nosotros (artículo 16).\n\n' +
  '## Con quién compartimos tus datos\n' +
  '- **Anfitrión de tu reserva**: nombre de los participantes y teléfono de contacto, solo para prestar el servicio.\n' +
  '- **Wompi (Bancolombia)**: datos necesarios para procesar el pago.\n' +
  '- **Proveedores tecnológicos** (alojamiento, correo) que actúan como encargados bajo contrato de transmisión y deber de confidencialidad.\n' +
  '- **Autoridades** que lo soliciten en ejercicio de sus funciones.\n' +
  'No vendemos ni alquilamos tus datos.\n\n' +
  '## Transferencias internacionales\n' +
  'Si un proveedor tecnológico guarda datos fuera de Colombia, lo hacemos solo hacia países con nivel adecuado de protección o con las garantías del artículo 26 de la Ley 1581 de 2012.\n\n' +
  '## Seguridad\n' +
  'Contraseñas cifradas con Argon2, conexión cifrada (HTTPS), cookies seguras, segundo factor de autenticación para el personal, control de acceso por roles y registros de auditoría. Si ocurre un incidente que comprometa tus datos, lo informaremos a la SIC y a ti.\n\n' +
  '## Conservación\n' +
  'Los documentos contables y de soporte de transacciones se conservan por **10 años** (Código de Comercio, artículo 60, y Ley 962 de 2005, artículo 28). Los demás datos se suprimen cuando dejan de ser necesarios o cuando lo pides, salvo un deber legal de conservarlos.\n\n' +
  '## Registro Nacional de Bases de Datos\n' +
  'Cuando la ley lo exija, inscribiremos nuestras bases de datos en el Registro Nacional de Bases de Datos (RNBD) que administra la SIC.\n\n' +
  '## Vigencia\n' +
  'Esta política rige desde su publicación. Te avisaremos por correo de cualquier cambio sustancial.';

const cancelaciones =
  AVISO +
  '## Antes de pagar\n' +
  'Cada experiencia muestra su política de cancelación en la ficha y en el resumen de pago. La política que aplica es la vigente el día que reservaste.\n\n' +
  '## Políticas de cancelación\n' +
  '### Flexible\n' +
  'Reembolso del **100 %** si cancelas con al menos 24 horas de anticipación al inicio de la experiencia.\n\n' +
  '### Moderada\n' +
  'Reembolso del **100 %** con 72 horas o más de anticipación; del **50 %** entre 72 y 24 horas; sin reembolso con menos de 24 horas.\n\n' +
  '### Estricta\n' +
  'Reembolso del **50 %** si cancelas con al menos 7 días de anticipación; sin reembolso después.\n\n' +
  '## Si cancela el anfitrión o TravelCol\n' +
  'Recibes el **100 %** de lo pagado, sin descuentos, o puedes elegir otra fecha si hay cupos. Lo mismo aplica cuando el anfitrión no se presenta o cambia de forma sustancial lo ofrecido.\n\n' +
  '## Fuerza mayor y clima\n' +
  'Si la experiencia no se puede realizar por razones de seguridad (lluvias fuertes, crecientes, cierre de vías u orden de autoridad), el anfitrión debe ofrecerte reprogramar sin costo o el reembolso del **100 %**, a tu elección.\n\n' +
  '## Derecho de retracto (Ley 1480 de 2011, artículo 47)\n' +
  'Como compras a distancia, puedes retractarte dentro de los **5 días hábiles** siguientes a la celebración del contrato, siempre que la experiencia **no haya comenzado a prestarse con tu acuerdo**. Si te retractas, te devolvemos todas las sumas pagadas, sin descuentos ni retenciones, en un plazo máximo de **30 días calendario**. Si la experiencia empieza antes de que pasen esos 5 días, aplica la política de cancelación.\n\n' +
  '## Reversión del pago (Ley 1480 de 2011, artículo 51, y Decreto 587 de 2016)\n' +
  'Si pagaste con un medio electrónico (tarjeta, PSE, Nequi, Daviplata) y fuiste víctima de fraude, la operación no fue solicitada, el servicio no se prestó o no corresponde a lo ofrecido, o es defectuoso, puedes pedir la reversión:\n' +
  '1. Presenta la queja ante TravelCol en /contacto dentro de los **5 días hábiles** siguientes a cuando supiste del problema.\n' +
  '2. En el mismo plazo, notifica al emisor de tu medio de pago (tu banco, Nequi o Daviplata).\n' +
  '3. Los participantes del proceso de pago tienen un plazo de **15 días hábiles** para hacer efectiva la reversión.\n\n' +
  '## Cómo se devuelve el dinero\n' +
  'Por el mismo medio de pago cuando es posible, o por transferencia a una cuenta a tu nombre. Cada reembolso queda registrado con su referencia y lo ves en "Mis reservas". El dinero llega según los tiempos de tu entidad financiera, normalmente entre 5 y 15 días hábiles.\n\n' +
  '## Hospedajes\n' +
  'Las reservas de hospedaje en el directorio siguen la política que el hotel muestra antes de pagar y las mismas reglas de retracto y reversión de este documento.\n\n' +
  '## ¿No estás de acuerdo?\n' +
  'Radica un reclamo en /contacto: te respondemos en máximo 15 días hábiles. También puedes acudir a la Superintendencia de Industria y Comercio.';

const proveedores =
  AVISO +
  '## Requisitos para publicar\n' +
  '- Documento de identidad del responsable y RUT.\n' +
  '- **Registro Nacional de Turismo (RNT) vigente** cuando tu actividad sea de prestador de servicios turísticos (Ley 300 de 1996, artículos 61 y 62; Ley 2068 de 2020; Decreto 1074 de 2015). La inscripción y su renovación anual se hacen ante la cámara de comercio.\n' +
  '- Permisos, licencias, seguros y certificaciones que tu actividad exija; por ejemplo, para turismo de aventura, la norma técnica sectorial que corresponda y pólizas de responsabilidad civil.\n' +
  'Sin RNT verificado, no publicamos experiencias que lo requieran. Si tu RNT vence o la autoridad informa una irregularidad, pausamos tus publicaciones (Decreto 1836 de 2021).\n\n' +
  '## Tus obligaciones como prestador\n' +
  '- Prestar el servicio tal como lo publicaste: precio, horario, inclusiones y condiciones (Ley 300 de 1996, artículo 62, y Ley 1480 de 2011).\n' +
  '- Información veraz y suficiente; nada de publicidad engañosa. El precio tachado de un descuento debe ser tu precio normal.\n' +
  '- Seguridad de los participantes: guías capacitados, equipo en buen estado y protocolos de emergencia.\n' +
  '- Respetar la política de cancelación publicada y los reembolsos que correspondan.\n' +
  '- Tratar los datos de los viajeros solo para prestar el servicio (Ley 1581 de 2012).\n' +
  '- Pagar la contribución parafiscal al turismo (FONTUR) cuando te corresponda (Ley 1101 de 2006, modificada por la Ley 2068 de 2020).\n\n' +
  '## Código de conducta contra la explotación sexual de menores\n' +
  'Al aceptar estas condiciones adoptas el código de conducta de la Ley 1336 de 2009: no ofrecer, permitir ni facilitar la explotación sexual de niñas, niños y adolescentes, informar a tus empleados y denunciar cualquier caso ante la Línea 141 del ICBF. Su incumplimiento causa el retiro inmediato de la plataforma y el reporte a las autoridades.\n\n' +
  '## Comisión\n' +
  'TravelCol cobra una comisión sobre el valor de cada reserva confirmada. El porcentaje vigente se informa en tu panel y queda registrado en cada transacción. Si publicas un descuento, la comisión se calcula sobre el precio con descuento.\n\n' +
  '## Liquidaciones\n' +
  'El valor neto (ventas menos comisión y reembolsos) se liquida periódicamente por transferencia a la cuenta registrada a tu nombre o al de tu empresa. Cada pago queda registrado con su referencia y lo ves en tu panel de finanzas.\n\n' +
  '## Impuestos y facturación\n' +
  'Eres responsable de tus obligaciones tributarias y de facturar el servicio cuando la ley lo exija. TravelCol factura su comisión según las normas de la DIAN.\n\n' +
  '## Suspensión\n' +
  'Podemos pausar o retirar publicaciones por documentos vencidos, reclamos graves, información falsa o incumplimiento de estas condiciones. Te informaremos el motivo y podrás responder.';

export const legalDocs = [
  { type: 'TERMS' as const, title: 'Términos y condiciones de uso', content: terminos },
  { type: 'PRIVACY' as const, title: 'Política de tratamiento de datos personales', content: privacidad },
  { type: 'CANCELLATION' as const, title: 'Política de cancelación y reembolsos', content: cancelaciones },
  { type: 'PROVIDER_TERMS' as const, title: 'Condiciones para anfitriones y proveedores', content: proveedores },
];
