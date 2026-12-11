# Extras a la carta y oferta para alcaldías

Publicidad por temporada que un negocio compra aparte de su plan (sirve con cualquier plan, incluso el gratis), y la oferta institucional para alcaldías.

## Extras a la carta

| Extra | Precio | Qué hace |
|---|---|---|
| Impulso de temporada | $40.000 por semana (1 a 8 semanas) | El negocio aparece en la **Vitrina de temporada** del inicio, del calendario de fiestas y de la guía de su municipio. |
| Evento destacado | $20.000, pago único | El evento va primero en la agenda (`/eventos`) con el sello «Destacado», hasta que termina. |

Precios en `packages/contracts/src/extras.ts` (`EXTRA_PRECIOS`). No tienen comisión.

### Flujo

1. El dueño pide el extra en **/cuenta/extras** (`POST /me/extras`). Para el impulso elige negocio (publicado), día de inicio (hoy o después) y semanas; el formulario sugiere las próximas fiestas de su municipio (`lib/historia.ts`).
2. Se crea en estado `PENDING_PAYMENT` con código `EX-XXXXXX`; se avisa al dueño y a la administración.
3. La administración registra el pago en **/admin/extras** (`POST /admin/extras/:id/pay`, solo rol ADMIN). Si se paga después del día de inicio, las semanas cuentan desde el pago.
4. Mientras esté `PAID` y vigente, sale en la vitrina (`GET /extras/vitrina?destination=`) o como evento destacado (`featured: true` en `/events`).

- El dueño puede cancelar mientras esté pendiente de pago; la administración puede cancelar en cualquier momento con motivo.
- No se permite un segundo extra abierto del mismo tipo para el mismo negocio o evento.
- La vitrina muestra hasta 6 negocios y rota el orden cada día para que todos salgan arriba.

## Alcaldías

Página pública **/para-alcaldias**: Pueblo Seguro, agenda de eventos y calendario de fiestas, estadísticas de visitas e información turística, contratables como **licencia anual** o **patrocinio**. No publica precios: el botón lleva a `/contacto?tipo=PETICION` para pedir propuesta.

> Pendiente de definir con el negocio: valor de la licencia por municipio y qué entrega exactamente el informe mensual de visitas.
