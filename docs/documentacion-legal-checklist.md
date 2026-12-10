# Documentación legal para operar TravelCol.online en Colombia (lista de chequeo)

> **Aviso.** Lista preparada por el equipo de desarrollo para organizar el trabajo con un abogado
> y un contador. **No es asesoría legal.** Las normas cambian y se reglamentan: valida cada punto
> con un profesional antes del lanzamiento. Complementa la matriz [cumplimiento.md](cumplimiento.md),
> que dice qué hace ya el software frente a cada obligación.

La plataforma es un **marketplace de turismo**: vende experiencias y hospedajes de terceros,
cobra con Wompi, se queda con una comisión y dispersa el resto a cada proveedor. Por eso le
aplican, a la vez, normas de turismo, de comercio electrónico, de datos personales, tributarias y
de pagos.

## 1. Constituir la empresa (antes de cobrar)

| Documento | Ante quién | Para qué |
|---|---|---|
| Escritura o documento de constitución (normalmente **S.A.S.**, Ley 1258 de 2008) con un objeto social que incluya intermediación turística y comercio electrónico | Cámara de Comercio | Que exista una persona jurídica que firme contratos, facture y responda |
| **Matrícula mercantil** y renovación anual (antes del 31 de marzo) | Cámara de Comercio | Obligatoria para ejercer comercio |
| **RUT** con las responsabilidades correctas (IVA, retención en la fuente, facturador electrónico) | DIAN | Identificación tributaria |
| Habilitación como **facturador electrónico** y proveedor tecnológico o solución gratuita de la DIAN | DIAN | Facturar la comisión de TravelCol y los planes de negocios |
| Cuenta bancaria empresarial | Banco | Recibir la comisión y vincularla a Wompi |
| Contrato con **Wompi** (pasarela) y con **Pagos a terceros** (dispersión) | Wompi / Bancolombia | Cobrar a turistas y pagar automáticamente a proveedores |

## 2. Turismo

| Documento | Ante quién | Norma de referencia |
|---|---|---|
| **Inscripción de TravelCol en el RNT** en la categoría que corresponda (agencia de viajes o plataforma electrónica de servicios turísticos) y renovación anual | Registro Nacional de Turismo (Confecámaras, por la Cámara de Comercio) | Ley 300 de 1996, Ley 1558 de 2012, **Ley 2068 de 2020** |
| Pago de la **contribución parafiscal al turismo** (FONTUR), si aplica a la categoría | FONTUR | Ley 1101 de 2006, Ley 2068 de 2020 |
| **Código de conducta contra la ESCNNA** firmado por TravelCol y exigido a proveedores | Mincomercio (registro del compromiso) | Ley 679 de 2001, Ley 1336 de 2009 |
| Verificación del **RNT vigente de cada proveedor** y hospedaje antes de publicar | (proceso interno; el software ya lo exige) | Ley 2068 de 2020 |
| Cláusula de responsabilidad e intermediación (TravelCol intermedia; el operador presta el servicio) | En los términos y en el contrato con proveedores | Ley 300 de 1996 (responsabilidad de agencias) |

## 3. Datos personales (Habeas Data)

| Documento | Ante quién | Norma de referencia |
|---|---|---|
| **Política de tratamiento de datos** definitiva (hoy es borrador en `/legal/privacidad`): responsable, finalidades, derechos, canal y plazos | Publicada en el sitio | Ley 1581 de 2012, Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015) |
| **Aviso de privacidad** y autorización en cada formulario que pide datos (ya hay casilla de aceptación) | Sitio | Ley 1581 de 2012 |
| Inscripción de las bases de datos en el **RNBD** (usuarios, proveedores, negocios, PQR, cuentas de cobro) si la empresa está obligada por su tamaño | Superintendencia de Industria y Comercio (SIC) | Decreto 1074 de 2015 y circulares de la SIC |
| **Manual interno de procedimientos** (consultas y reclamos en 10 y 15 días hábiles, incidentes de seguridad, reporte a la SIC) | Documento interno | Ley 1581 de 2012 |
| Contratos de **transmisión de datos** con los encargados (hosting, correo, Wompi) y análisis de transferencia internacional si el servidor está fuera de Colombia | Documento interno | Ley 1581 de 2012, art. 26 |

## 4. Comercio electrónico y consumidor

| Documento | Norma de referencia |
|---|---|
| **Términos y condiciones** definitivos (hoy borrador): identificación de TravelCol (razón social, NIT, domicilio, correo), cómo se forma el contrato, precios, cancelaciones y reembolsos | Ley 1480 de 2011 (art. 50), Ley 527 de 1999 |
| **Políticas de cancelación y reembolso** (Flexible, Moderada y Estricta, ya en el software) y postura sobre el **derecho de retracto** en servicios turísticos con fecha | Ley 1480 de 2011 (art. 47) |
| Procedimiento de **reversión del pago** (plazo de 5 días hábiles para solicitarla) | Ley 1480 de 2011 (art. 51), Decreto 587 de 2016 |
| Canal de **PQR** con radicado (ya existe) y tiempos de respuesta publicados | Ley 1480 de 2011 |
| **Política de cookies** (si se agrega analítica o publicidad) | Ley 1581 de 2012 |
| Reglas de mensajes comerciales (horarios y opción de no recibir) si se envían promociones | Ley 2300 de 2023 |
| Advertencias en venta de licor (mayores de 18 y consumo responsable; ya visibles) | Ley 124 de 1994 |

## 5. Contratos con proveedores y negocios

| Documento | Qué debe decir |
|---|---|
| **Contrato de vinculación / mandato con proveedores de experiencias** | Comisión, recaudo por cuenta del proveedor, momento del pago, cancelaciones, responsabilidad por el servicio, pólizas, RNT vigente, compromiso ESCNNA y tratamiento de datos de los turistas |
| **Contrato con hospedajes** | Lo mismo, más tarifas por noche, cupos, check-in y política de cancelación |
| **Términos del directorio de negocios** (planes pagos) | Precio del plan, renovación, verificación de documentos y retiro de publicaciones |
| **Autorización de dispersión** | Que el proveedor autoriza pagarle a la cuenta que registró (el formulario de cobros ya pide declarar que es su titular) |

## 6. Tributario y pagos

| Tema | Qué definir con el contador |
|---|---|
| Modelo de ingreso (**mandato/intermediación**: TravelCol factura solo su comisión; el proveedor factura su servicio) | Evita declarar como ingreso propio todo lo que se recauda |
| IVA sobre la comisión, retenciones e ICA del municipio | Afectan el neto del proveedor |
| Facturación electrónica de comisiones y planes | Proveedor tecnológico DIAN |
| Información exógena y soporte de cada dispersión (Wompi entrega el comprobante) | Conciliación mensual |
| Prevención de lavado de activos (**SAGRILAFT** o programa simple de debida diligencia) si la empresa supera los topes de la Supersociedades | Conocimiento del proveedor antes de pagarle |

## 7. Propiedad intelectual

| Documento | Ante quién |
|---|---|
| **Registro de la marca "TravelCol"** (nombre y logo) en las clases de servicios turísticos y de plataforma (por ejemplo 35, 39 y 42) | SIC |
| Registro del **software** como obra (opcional, da prueba de autoría) | Dirección Nacional de Derecho de Autor (DNDA) |
| Cesión de derechos del código por parte de quienes lo desarrollan | Contrato privado |
| Licencias de las fotos (Unsplash, con créditos en `/creditos`) y de las librerías de código abierto | Archivo interno |
| Titularidad del dominio a nombre de la empresa | Registrador del dominio |

## 8. Seguridad y operación

- Política de seguridad de la información y plan de respuesta a incidentes (ver [seguridad.md](seguridad.md)).
- Copias de seguridad probadas (ver [respaldos.md](respaldos.md)).
- Antes de producción: `PAYMENTS_SIMULATOR=false` (la API se niega a arrancar si está activo), llaves reales de Wompi y documentos legales sin la marca de borrador.

## 9. Publicar en internet (producción)

| Requisito | Detalle |
|---|---|
| **Dominio** (por ejemplo `travelcol.co` o `.com.co`) registrado a nombre de la empresa | Registrador acreditado; datos de contacto de la empresa, no personales |
| Datos legales visibles en el sitio | Razón social, NIT, domicilio, correo y teléfono de contacto, número de RNT de TravelCol y enlace a la SIC (pie de página y términos) |
| Hosting y transferencia de datos | Si el servidor está fuera de Colombia, revisar que el país tenga nivel adecuado de protección o tener contrato de transmisión; mencionarlo en la política de datos |
| Certificado HTTPS | El despliegue con Caddy lo obtiene solo |
| Documentos para Wompi (vinculación comercial) | Normalmente: certificado de Cámara de Comercio, RUT, cédula del representante legal, certificación bancaria y descripción del negocio; Wompi revisa que el sitio muestre términos, políticas y datos de contacto |
| Correo transaccional del dominio | SPF, DKIM y DMARC configurados para que los correos no lleguen a spam |
| Versiones definitivas de `/legal/*` | Quitar la marca `0.1-borrador` y pedir aceptar de nuevo cuando cambien |

## 10. Si hay equipo de trabajo

- Contratos laborales o de prestación de servicios, afiliación a seguridad social (EPS, pensión, ARL) y parafiscales.
- Acuerdos de confidencialidad y de cesión de derechos patrimoniales sobre el código y los diseños.
- Para soporte y administración: compromiso de confidencialidad sobre datos personales y documentos de proveedores.

## Orden sugerido

1. Constituir la S.A.S., RUT, matrícula y cuenta bancaria.
2. RNT de TravelCol y código de conducta ESCNNA.
3. Términos, política de datos y contratos con proveedores revisados por abogado.
4. Facturación electrónica y modelo tributario con el contador.
5. Contratos con Wompi (recaudo y dispersión).
6. RNBD (si aplica) y registro de la marca.
7. Lanzamiento.
