# Directorio de comercios locales con mensualidad

Además de las experiencias turísticas, TravelCol.online publica comercios de cualquier categoría de
Villeta, Sasaima y La Vega (tiendas de barrio, droguerías, hoteles, licoreras, panaderías,
supermercados, restaurantes, cafeterías, ferreterías y otros). Cada comercio paga una **mensualidad**
para estar publicado.

## Ciclo de vida

| Estado | Qué significa | Visible en `/negocios` |
| --- | --- | --- |
| `PENDING_REVIEW` | El dueño lo registró; la administración revisa la ficha. | No |
| `PENDING_PAYMENT` | Aprobado; se emitió la primera cuota. | No |
| `ACTIVE` | Cuota al día. | Sí |
| `SUSPENDED` | Cuota vencida tras los días de gracia, o desactivado a mano por ADMIN. | No |
| `REJECTED` | No aprobado (con nota para el dueño). | No |

- La facturación corre cada día (worker) y también puede lanzarla ADMIN desde `/admin/negocios/cuotas`.
- La cuota del mes siguiente se emite `BUSINESS_RENEWAL_NOTICE_DAYS` (7) días antes del vencimiento.
- Una cuota sin pagar pasa a `OVERDUE` tras `BUSINESS_GRACE_DAYS` (5) días y el negocio se desactiva.
- Al pagar (Wompi o pago manual registrado por ADMIN) el negocio se reactiva de inmediato.
- **Prueba gratis** (`BUSINESS_TRIAL_DAYS`, 10 por defecto; 0 la desactiva): la primera vez que un negocio usa Destacado o Premium (al aprobarlo o al subir desde Gratis) se publica de inmediato con ese plan, sin cuota. La cuota llega antes de que termine la prueba; si no la paga, el negocio sigue publicado con el plan Gratis (no se desactiva). Si la paga después, vuelve al plan de la cuota con el mes de regalo del primer pago. Solo una prueba por negocio (`trial_ends_at`).

## Pago

- **Wompi:** el dueño pulsa “Pagar con Wompi” en `/cuenta/negocios`. La API firma el checkout
  (`POST /me/businesses/invoices/:id/checkout`) y el webhook firmado `/webhooks/wompi` marca la cuota
  como pagada. Un monto distinto o un doble pago se marcan para revisión del equipo.
- **Efectivo o transferencia:** ADMIN lo registra con referencia en `/admin/negocios/cuotas`.

## Páginas

| Ruta | Quién | Contenido |
| --- | --- | --- |
| `/negocios` | Público | Buscador, filtros por categoría y municipio, tarjetas (JSON-LD `ItemList`). |
| `/negocios/[slug]` | Público | Ficha con llamada, WhatsApp, mapa y horario (JSON-LD del tipo según categoría: `Pharmacy`, `Bakery`, `Hotel`…). |
| `/para-negocios` | Público | Planes mensuales, pasos y reglas de pago. |
| `/cuenta/negocios` | Dueño | Estado de cada negocio, cuotas y pago con Wompi. |
| `/cuenta/negocios/nuevo`, `/cuenta/negocios/[id]` | Dueño | Registro y edición de la ficha. |
| `/admin/negocios` | ADMIN / SUPPORT | Revisión (aprobar/rechazar); ADMIN además desactiva o reactiva. |
| `/admin/negocios/cuotas` | ADMIN / SUPPORT | Cuotas, totales, registro de pagos manuales y anulación (ADMIN). |

El listado público se cachea hasta 30 s y la ficha hasta 60 s: un negocio desactivado deja de salir en
la API de inmediato y en la web en menos de un minuto.

Las licoreras se marcan como categoría para mayores de 18 años y su ficha muestra el aviso legal.

### Logo propio (Premium)

El plan con `logo_enabled` (Premium) muestra el logo del negocio junto al nombre en la ficha y en la tarjeta del directorio.
El dueño lo sube en **Mi cuenta → Mis negocios → Editar** (`PUT /me/businesses/:id/logo`, campo `logo`, JPG/PNG/WebP de hasta 2 MB).
La API lo ajusta dentro de 400×400 px sin recortar, lo guarda en WebP sin metadatos y conserva la transparencia.
Si el negocio baja de plan, el logo se conserva pero deja de mostrarse. Si no tiene logo, el equipo se lo diseña (servicio manual del plan).

## Descubrir y comparar

Inspirado en los patrones de búsqueda de los grandes portales de viajes (no en su marca), para que el
visitante compare comercios antes de salir.

### Horario estructurado y "Abierto ahora"

- El dueño marca cada día como cerrado, 24 horas o con hasta tres franjas (jornada partida). Un
  cierre anterior a la apertura termina al día siguiente (por ejemplo 18:00–02:00).
- Se guarda en `businesses.weekly_hours` (JSON) y se valida con `weeklyHoursSchema`
  (`packages/contracts/src/hours.ts`). Colombia no tiene horario de verano: siempre UTC−5.
- La insignia "Abierto · cierra a las…" / "Cerrado · abre…" se calcula **en el navegador** cada
  minuto, porque las páginas se cachean; el servidor nunca muestra un estado viejo.
- La ficha publica `openingHoursSpecification` en schema.org. El texto libre `openingHours` sigue
  como resumen y respaldo para negocios sin horario estructurado.

### Filtros del directorio

`GET /businesses` acepta `abierto=1`, `whatsapp=1`, `calificacion=1..5` y
`orden=destacados|calificacion|nombre|recientes`. "Abierto ahora" se evalúa en memoria sobre un máximo
de 2.000 negocios por consulta (suficiente para un directorio municipal) y se pagina sobre los abiertos.

### Mapa (Leaflet + OpenStreetMap)

- Decisión de Leonel (7-dic-2026): Leaflet con teselas de OpenStreetMap, sin llaves ni costos.
- `GET /businesses/map?destination=&category=` devuelve solo negocios publicados con ubicación.
- Mapas en `/negocios?vista=mapa`, en cada municipio y en la ficha. El dueño marca su punto tocando el
  mapa del formulario (no se usa la geolocalización del navegador: la política de permisos la bloquea).
- La CSP permite imágenes de `https://tile.openstreetmap.org`.
- **Antes de producción:** la política de uso de teselas de OpenStreetMap no admite tráfico alto. Con
  muchas visitas hay que pasar a un proveedor de teselas (MapTiler, Stadia, Thunderforest) o servidor
  propio; solo cambia la URL de teselas y la CSP.

### Favoritos

`PUT/DELETE /me/business-favorites/:id`, `GET /me/business-favorites` y
`GET /business-favorites/state` (pública: dice si hay sesión, sin generar un 401 por visita anónima).
Se ven en **Mi cuenta → Favoritos**.

### Reseñas con fotos

- `POST /businesses/:id/reviews` (multipart): 1–5 estrellas, comentario de 15 a 1.500 caracteres y
  hasta 3 fotos JPG/PNG/WebP de 5 MB. Requiere correo verificado; una por persona y negocio; el dueño
  no puede reseñar su propio negocio. Límite de peticiones igual al del inicio de sesión.
- Las fotos se validan por firma y se re-codifican (se quita EXIF/GPS) antes de guardarse.
- Con enlaces, la reseña queda oculta hasta moderación (`/admin/negocios/resenas`).
- `rating_avg` y `rating_count` se recalculan al crear o moderar, para ordenar sin agregaciones.
- El nombre público del autor se abrevia ("Ana M.").

## Reservar hospedaje

Los negocios de la categoría **Hoteles y hospedajes** (`business_categories.supports_lodging`) pueden
publicar habitaciones y recibir reservas por noche pagadas con Wompi.

### Modelo

- `lodging_rooms`: tipo de habitación (camas, huéspedes máximos, cuántas idénticas hay, precio base
  por noche y servicios).
- `lodging_nights`: una fila por habitación y noche solo cuando hay algo especial: precio de temporada,
  cierre o unidades reservadas. Sin fila = abierta al precio base.
- `lodging_bookings` + `lodging_payments`: reserva con instantánea del precio de cada noche e intentos
  de pago de Wompi.

### Reglas

- Fechas como días calendario de Colombia (`AAAA-MM-DD`); la noche D es entrada D, salida D+1.
  Máximo 30 noches y hasta un año adelante.
- **Sin sobreventa:** al apartar, la API bloquea la habitación (`FOR UPDATE`) y suma una unidad por
  noche solo si queda cupo y la noche no está cerrada; si una noche falla, se revierte todo.
- El apartado dura `BOOKING_HOLD_MINUTES`. El trabajo `expirar-hospedaje` libera las noches de las
  reservas sin pagar, salvo que haya un pago en curso en Wompi (PSE/Nequi) de la última hora.
- La reserva se confirma **solo** con el webhook firmado de Wompi (importe, moneda y transacción
  verificados). Si el pago llega después de vencer el apartado, se avisa a la administración para
  revisar disponibilidad o reembolsar.
- El dueño no puede reservar en su propio hotel. El hotel ve nombre y celular del huésped, nunca su correo.

### Dinero: comisión igual en todos los planes

- Decisión de Leonel (7-dic-2026): TravelCol cobra con Wompi y transfiere al hotel. Desde el 11-dic-2026 todos los planes (Gratis, Destacado y Premium) pagan la misma comisión:
  - **8 %** en hospedaje. La variable `LODGING_COMMISSION_BPS` (por defecto 800) fija ese porcentaje.
- La comisión que aplica se guarda en la reserva (`commission_bps`) en el momento de reservar.
  - Se cobra al hotel al liquidar, sobre lo que el hotel conserva (el total menos los reembolsos). Al huésped no se le suma nada.
- Valor que se transfiere: `payout_cop = retenido − commission_cop − payout_fee_cop`.
- En **Administración → Pagos a hoteles** se registra la transferencia. Allí se anota el costo de Wompi, tomado del panel de Wompi por la referencia, y la referencia bancaria.

**Plan anual:** cada pago de 12 meses o más suma 1 mes de regalo en cualquier plan. Este mes se acumula con el mes de bienvenida del primer pago (`annualBonusMonths` en contracts).

### Pantallas

- Ficha del hotel: "Habitaciones desde…", búsqueda por fechas y huéspedes, cotización por noche y
  reserva → Wompi.
- **Mi cuenta → Mis hospedajes:** estado, pagar o cancelar mientras está apartada.
- **Mis negocios → Habitaciones y reservas:** tipos de habitación, calendario mensual (precio especial,
  cerrar/reabrir por rango) y reservas recibidas con lo transferido.

### Pendiente antes de producción

- Política de cancelación y reembolso de reservas ya pagadas (hoy solo se cancelan las no pagadas).
- Revisión jurídica y tributaria de recaudar dinero de terceros (mandato/recaudo, facturación del
  hotel al huésped, retenciones). No es asesoría legal: requiere contador/abogado.
- Filtro "disponible en estas fechas" en el directorio.

## Mensajes y confianza

### Mensajes entre viajeros y negocios

- En la ficha, **Enviar mensaje** abre (o continúa) una conversación por viajero y negocio. Se exige sesión con correo verificado; el dueño no puede escribirse a sí mismo.
- Bandeja en **Mi cuenta → Mensajes**, con pestaña *Mis negocios* para dueños y contador de no leídos en el menú (se actualiza cada minuto; el hilo abierto, cada 10 s).
- Avisos: una notificación y un correo por *tanda* (solo si el destinatario ya había leído todo), no uno por mensaje.
- Anti-abuso: 30 mensajes por minuto por usuario, máximo 15 conversaciones nuevas por día, mensajes de hasta 2.000 caracteres. Los mensajes con enlaces muestran una advertencia de seguridad. El dueño puede **bloquear** al viajero de una conversación.
- Privacidad: el negocio ve el nombre corto del viajero («Ana M.»), nunca su correo. Si el viajero tiene reservas de hospedaje con el negocio, el dueño ve sus códigos y fechas.
- **Tiempo y tasa de respuesta** (últimos 90 días, desde 3 conversaciones): mediana de minutos hasta la primera respuesta y % respondido en 24 h. Se recalcula al responder y cada 6 horas en el worker. La ficha muestra «Suele responder en…».

### Negocio verificado

- El dueño sube **RUT**, **certificado de Cámara de Comercio** o **RNT** (PDF, JPG o PNG, máx. 10 MB) en *Mis negocios → Verificar negocio*. El archivo es privado (`private/business-verification/…`); a las imágenes se les quita EXIF y los PDF con JavaScript se rechazan.
- Soporte o administración lo revisa en **/admin/negocios/verificacion** (cada descarga queda en la auditoría). Al aprobar, la ficha y las tarjetas muestran el sello **Verificado** y el directorio permite filtrar «Solo verificados». Solo ADMIN puede quitar el sello.

### Reportes de negocios

- Cualquier usuario verificado puede **reportar** un negocio (datos equivocados, cerrado, estafa, cobros abusivos, trato inapropiado, actividad ilegal u otro). Un solo reporte abierto por persona y negocio.
- Cola en **/admin/negocios/reportes** con el número de reportes abiertos por negocio. Al resolver o descartar, el usuario recibe la respuesta en sus notificaciones.

### Reseñas «Se hospedó aquí»

Las reseñas de quien tuvo una estadía confirmada (reservada por TravelCol y ya iniciada) muestran el sello **Se hospedó aquí**.

### Filtro por fechas

En *Más filtros* del directorio: **llegada, salida y huéspedes** muestran solo hospedajes con al menos un tipo de habitación libre todas las noches y con capacidad suficiente.

### Cancelación de hospedaje

Decisión de Leonel (7-dic-2026): **cada hotel elige** su política entre Flexible, Moderada o Estricta (las mismas reglas de las experiencias, `packages/contracts/src/policies.ts`).

| Política | Reembolso |
|---|---|
| Flexible | 100 % con 24 h o más de anticipación |
| Moderada (por defecto) | 100 % con 72 h o más; 50 % entre 72 y 24 h |
| Estricta | 50 % con 7 días o más |

- La anticipación se cuenta hasta las **3:00 p. m. (hora de Colombia) del día de llegada**. La política se copia en la reserva: si el hotel la cambia, no afecta reservas hechas.
- El viajero ve la política antes de pagar y, en *Mis hospedajes*, cuánto le devolverían si cancela hoy.
- Al cancelar una reserva pagada: se liberan las noches, el reembolso queda **por hacer** y lo que no se devuelve sigue siendo del hotel. La administración hace la devolución en el panel de Wompi y registra su referencia en *Pagos a hoteles → Reembolsos por hacer*; el huésped recibe un aviso.
- Liquidación al hotel = cobrado − devuelto − costo de Wompi (restricción en la base de datos). Si la reserva ya se liquidó al hotel, el huésped no puede cancelar desde la app (debe escribir a Contacto): por eso se recomienda liquidar después de la llegada.

**Pendiente antes de producción:** revisión jurídica de las políticas frente al Estatuto del Consumidor (Ley 1480 de 2011, derecho de retracto) y automatizar el reembolso con la API de Wompi.

## Negocios en línea (con dominio propio)

Tiendas que venden por internet desde la región, sin local abierto al público. Pagan **los mismos planes** que los negocios con local.

- **Registro:** en *Publicar negocio* se elige "Vendo por internet con mi dominio" (o se entra con `/cuenta/negocios/nuevo?enLinea=1`). Pide la dirección de la tienda (`https://…`) y la cobertura de envíos (municipio, departamento o todo el país). No pide dirección física ni mapa.
- **Dominio único:** dos negocios no pueden registrar el mismo dominio (409).
- **Sello "Dominio verificado":** el dueño publica en su DNS un registro TXT `travelcol-verificacion=<token>` en `_travelcol.<dominio>` o en la raíz, y pulsa *Verificar* en su panel (`POST /me/businesses/:id/domain/verify`, máximo 10 por minuto). La API solo consulta DNS: no visita la página, así que no hay riesgo de SSRF.
- **Revisión diaria:** el job `revisar-dominios` quita el sello si el registro desaparece. Un error de DNS no lo quita.
- **Cambiar el dominio** borra el sello y genera un token nuevo.
- **Público:** `/negocios-en-linea` (búsqueda, municipio de origen, "Solo dominio verificado", categorías). Los enlaces a la tienda llevan `rel="noopener sponsored"` y la ficha usa JSON-LD `OnlineStore`.
- **Pruebas:** `DOMAIN_VERIFY_FAKE=found|missing` simula la consulta DNS (prohibido en producción). Los dominios de demostración usan `.example`.

## Referidos y QR

- Cada negocio tiene un código de referido (8 caracteres) que ve solo su dueño en la pantalla de edición, con enlace para copiar y compartir por WhatsApp (`/cuenta/negocios/nuevo?ref=CODIGO`).
- Cuando el negocio invitado paga una cuota con valor, quien invitó gana 1 mes (`REFERRAL_BONUS_MONTHS`): una sola vez por invitado y hasta 12 premios por negocio. Si quien invita tiene plan pago al día, el mes se suma de inmediato; si está en Gratis o vencido, queda como crédito y se aplica en su próximo pago. Nadie puede usar su propio código.
- QR imprimible del negocio: `/cuenta/negocios/[id]/qr`. QR de «Pueblo Seguro» para taxis, mostradores y terminal: `/destinos/[slug]/seguro/imprimir`. Mientras `NEXT_PUBLIC_SITE_URL` sea localhost los QR no sirven para imprimir (la página lo avisa).

## Contacto y PQR

- Cada solicitud recibe un **radicado** y la fecha límite de respuesta en **días hábiles colombianos** (festivos de la Ley Emiliani y Semana Santa incluidos): 15 días para peticiones, quejas, reclamos y sugerencias; 10 para consultas de datos personales (Ley 1581 de 2012).
- El usuario recibe un correo con el radicado y el equipo una copia (a `EMPRESA_CORREO`, o a `ALERTAS_CORREO` si falta).
- En `/contacto#consultar` cualquiera consulta el estado con radicado + correo (`POST /support/tickets/status`; si el correo no coincide responde 404, sin revelar que el radicado existe).
- En *Admin → PQR* se ordenan por antigüedad y se marcan las vencidas.
