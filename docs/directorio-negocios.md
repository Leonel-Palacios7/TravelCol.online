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
