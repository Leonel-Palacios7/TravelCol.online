# ADR 0010: Pago automático a proveedores y hoteles al aprobarse el cobro

- Estado: aceptada (09-dic-2026). Reemplaza la parte de ADR-0006 que decía «No hay pagos automáticos a proveedores».

## Contexto
El dueño de la plataforma pidió que, apenas el pago del cliente quede aprobado, el dinero vaya directo al medio de cobro que cada proveedor de experiencias o negocio registre en su perfil.

## Decisión
- Cada proveedor y cada negocio registra una **cuenta de cobro** (banco, Nequi o Daviplata). El número y el documento del titular se guardan cifrados (AES-256-GCM, `secret-box`); solo se muestran los 4 últimos dígitos. La administración la **verifica** antes del primer pago y cualquier cambio la devuelve a revisión (protege contra desvíos si roban una sesión).
- Cuando Wompi aprueba el cobro se crea un `Disbursement` en la misma transacción:
  - Experiencia: subtotal − comisión de TravelCol (`provider_net_cop`).
  - Hospedaje: total − costo estimado de la pasarela (`WOMPI_FEE_BPS` + `WOMPI_FEE_FIXED_COP`, más IVA). TravelCol no cobra comisión.
- El worker (cada minuto) lo envía con la API de **Wompi Pagos a terceros** (`POST /payouts`, `idempotency-key` = referencia) y consulta el estado de la transacción hasta `APPROVED` o `FAILED`. Sin llaves queda en `MANUAL` para que la administración transfiera y registre la referencia.
- Contabilidad: al enviar se crea una liquidación en borrador con los asientos de esa venta (y las deudas por reembolsos de ventas ya pagadas); al confirmarse se marca pagada y se escribe el `PAYOUT`. Si el banco rechaza, la liquidación se anula y los asientos vuelven a quedar pendientes.
- `PAYOUT_RELEASE=DESPUES_DEL_SERVICIO` permite volver a pagar el día de la experiencia o de la llegada.

## Consecuencias
- Si un cliente cancela después del pago al proveedor, el reembolso deja saldo negativo y se descuenta del siguiente pago. En hospedaje, una reserva ya pagada al hotel no se cancela desde la app (va por Contacto).
- Requiere activar Pagos a terceros en Wompi (lo hace el representante legal) y fondear la cuenta origen.
- Pendiente con contabilidad y jurídica: retenciones (ReteFuente, ReteICA, ReteIVA), GMF y facturación de la comisión.
