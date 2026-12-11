# Extras a la carta y oferta para alcaldías

Publicidad por temporada que un negocio compra aparte de su plan (sirve con cualquier plan, incluso el gratis), y la oferta institucional para alcaldías.

## Extras a la carta

| Extra | Precio inicial | Qué hace |
|---|---|---|
| Impulso de temporada | $40.000 por semana (1 a 8 semanas) | Hasta 3 negocios salen primero en el directorio (su categoría y búsquedas, orden por defecto) con «Patrocinado»; rotan cada día. |
| Evento destacado | $20.000, pago único | El evento va primero en la agenda (`/eventos`) con el sello «Destacado», hasta que termina. |
| Vitrina en el inicio | $60.000 por semana | Cupo en la «Vitrina de temporada» de la portada. |
| Vitrina en el calendario | $35.000 por semana | Cupo en la vitrina de `/eventos` y `/calendario-de-fiestas`. |

- Los precios de las vitrinas ($60.000 y $35.000) los propuso Claude; Leonel los aceptó al elegir traerlos.
- La administración cambia precios y cupos en **/admin/extras** (`PUT /admin/extras/config`, guardado en `platform_settings` con la clave `extras_config`). Los valores por defecto están en `packages/contracts/src/extras.ts`.
- Las vitrinas solo se venden por semanas (lunes a domingo) **de temporada**: fiestas del municipio, fechas especiales (Velitas, Novena, Navidad, fin de año) o festivos. Las fechas están en `packages/contracts/src/fiestas.ts`; deben coincidir con `apps/web/src/lib/historia.ts`.
- Cada vitrina tiene 4 cupos por semana y municipio (editable). Una solicitud sin pagar guarda su cupo 2 días.
- No tienen comisión.

### Flujo

1. El dueño pide el extra en **/cuenta/extras** (`POST /me/extras`). Para el impulso elige negocio (publicado), día de inicio (hoy o después) y semanas; el formulario sugiere las próximas fiestas de su municipio (`lib/historia.ts`).
2. Se crea en estado `PENDING_PAYMENT` con código `EX-XXXXXX`; se avisa al dueño y a la administración.
3. Pago: con Wompi desde «Mis extras» (`POST /me/extras/:id/checkout`). El webhook aprobado lo activa solo (`promo_extra_payments`). Si paga por transferencia, la administración lo registra en **/admin/extras** (`POST /admin/extras/:id/pay`, solo ADMIN). Un impulso pagado después del día de inicio cuenta sus semanas desde el pago; la semana de una vitrina es fija.
4. Mientras esté `PAID` y vigente: vitrinas en `GET /extras/vitrina?lugar=inicio|calendario`, impulso con `sponsored: true` en `GET /businesses`, evento con `featured: true` en `/events`.

- El dueño puede cancelar mientras esté pendiente de pago; la administración puede cancelar en cualquier momento con motivo.
- No se permite un segundo extra abierto del mismo tipo para el mismo negocio o evento.
- La vitrina muestra hasta 6 negocios y rota el orden cada día para que todos salgan arriba.

## Alcaldías

Página pública **/para-alcaldias**: Pueblo Seguro, agenda de eventos y calendario de fiestas, estadísticas de visitas e información turística, contratables como **licencia anual** o **patrocinio**. No publica precios: el botón lleva a `/contacto?tipo=PETICION` para pedir propuesta.

La administración registra cada convenio en **/admin/convenios** (`municipal_agreements`, solo ADMIN):

- **Licencia**: genera un enlace privado `/informe/<token>` con cifras agregadas del municipio para 30, 90 o 365 días: visitas a fichas de negocios por día, contactos por canal, negocios más vistos, negocios publicados y eventos. No muestra datos de personas. Al cancelar el convenio, el enlace deja de funcionar.
- **Patrocinio**: mientras esté vigente, la guía del municipio muestra «Con el apoyo de <patrocinador>» con su enlace (`rel="sponsored"`).

> Pendiente de definir con el negocio: valor de la licencia y del patrocinio por municipio.
