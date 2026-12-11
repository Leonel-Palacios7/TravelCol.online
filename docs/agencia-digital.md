# Agencia digital

Servicios que TravelCol presta a los negocios del directorio: fotografía profesional, manejo de redes,
página web, perfil de Google Maps y logo e identidad visual. **No hay precios fijos**: cada pedido se cotiza.

## Flujo

1. El dueño pide el servicio en **Mi cuenta → Agencia digital** (`POST /me/agency/orders`). No tiene costo.
2. Administración o soporte cotiza con valor y alcance (`POST /admin/agency/orders/:id/quote`). El negocio recibe una notificación.
3. Cuando llega el pago, **solo administración** lo registra (`/pay`, con medio y referencia).
4. Al terminar, se marca la entrega (`/deliver`). Cada paso queda en la auditoría.

El negocio puede cancelar mientras el pedido no esté pagado. No se permite más de un pedido abierto del mismo servicio por negocio.

## Catálogo

Lo crea la migración `20261211050000_agencia_digital` (tabla `agency_services`). Para cambiar textos o
desactivar un servicio, edite la tabla (`is_active = false`).

## Pendiente

- Pago en línea (hoy el pago se registra a mano, como las cuotas por transferencia).
- Facturación electrónica de estos servicios.
