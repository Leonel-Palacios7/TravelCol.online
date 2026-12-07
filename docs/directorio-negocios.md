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
