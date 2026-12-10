# ADR 0010: Pago automático a proveedores y hoteles

- Estado: aceptada (10-dic-2026). Reemplaza la parte de ADR-0006 que decía «No hay pagos automáticos a proveedores». Basada en la propuesta hecha en el PC del dueño (09-dic), ajustada a lo que quedó implementado en `main`.

## Contexto
El dueño de la plataforma pidió que el dinero de cada venta llegue directo al medio de cobro que cada proveedor de experiencias o negocio registre en su perfil, sin que la administración tenga que transferir a mano.

## Decisión
- Cada proveedor y cada negocio registra una **cuenta de cobro** (banco, Nequi o Daviplata). El número y el documento del titular se guardan cifrados (AES-256-GCM, `secret-box`); solo se muestran los 4 últimos dígitos. La administración la **verifica** antes del primer pago, y cualquier cambio la devuelve a revisión y avisa por correo al dueño (protege contra desvíos si roban una sesión).
- **Cuándo se paga** lo define `PAYOUT_TIMING` (decisión del dueño del 08-dic: «al día siguiente del servicio»):
  - `AFTER_SERVICE` (por defecto): un día después de la experiencia o de la llegada.
  - `AFTER_CANCEL_WINDOW`: cuando cierra la ventana de reembolso de la política de cancelación.
  - `ON_APPROVAL`: apenas Wompi aprueba el cobro.
- **Cuánto se paga**:
  - Experiencia: liquidación del proveedor (ventas − comisión de TravelCol − reembolsos).
  - Hospedaje: total − lo devuelto − costo estimado de la pasarela (`GATEWAY_FEE_BPS` + `GATEWAY_FEE_FIXED_COP`, más IVA). TravelCol no cobra comisión.
- Un trabajo periódico crea las transferencias vencidas (idempotente por liquidación y por reserva) y otro las envía con **Wompi Pagos a terceros** (`idempotency-key` = referencia). Wompi confirma con un evento firmado. Sin llaves, la administración transfiere a mano y registra la referencia (`MANUAL:<referencia>`).
- Contabilidad: al confirmarse la transferencia se marca pagada la liquidación y se escribe el asiento `PAYOUT` en el libro (ADR-0006).

## Alternativa descartada
La versión del PC pagaba en el mismo instante de la aprobación y usaba la variable `PAYOUT_RELEASE=DESPUES_DEL_SERVICIO` para retrasarlo. Se dejó un solo nombre (`PAYOUT_TIMING`) con pago después del servicio por defecto, porque así una cancelación con reembolso casi nunca deja al prestador con saldo negativo.

## Consecuencias
- Si un cliente cancela después del pago al prestador, el reembolso deja saldo negativo y se descuenta del siguiente pago.
- Requiere activar Pagos a terceros en Wompi (lo hace el representante legal) y fondear la cuenta origen.
- Pendiente con contabilidad y jurídica: retenciones (ReteFuente, ReteICA, ReteIVA), GMF, recaudo a nombre de terceros y facturación de la comisión.
