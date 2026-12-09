# Entorno de pruebas (staging)

Staging es una copia de producción con datos y dinero de prueba. Sirve para ensayar cada versión antes de publicarla y para cerrar la brecha P0 n.º 7 ([brecha-a-produccion.md](brecha-a-produccion.md)). Nada de lo que pase aquí toca clientes reales.

## Qué necesitas

| Pieza | Recomendación económica | Nota |
|---|---|---|
| Dominio | `staging.travelcol.online` (subdominio del dominio real) | Con HTTPS (Caddy lo obtiene solo) |
| Servidor | VPS de 2 vCPU / 4 GB (o PaaS) | El mismo tipo que usarás en producción |
| Base de datos | PostgreSQL 18 **separada** de producción | Nunca compartir base con producción |
| Archivos | Bucket propio (`STORAGE_DRIVER=s3`, p. ej. Cloudflare R2) o disco | Bucket privado, distinto del de producción |
| Pagos | Wompi **Sandbox** (`pub_test_…`, `prv_test_…`) y PayPal Sandbox | Jamás llaves de producción en staging |
| Correo | El mismo proveedor SMTP que producción, con remitente `staging@…` | O `MAIL_DRIVER=log` si no quieres enviar |

## Variables clave (diferencias con producción)

```dotenv
NODE_ENV=production          # se prueba igual que en producción
WEB_URL=https://staging.travelcol.online
WOMPI_ENV=SANDBOX
WOMPI_API_URL=https://sandbox.wompi.co/v1
WOMPI_VERIFY_WITH_API=true   # consulta cada transacción en Wompi antes de confirmar
WOMPI_SIMULATOR=false        # prohibido con NODE_ENV=production
PAYPAL_ENV=SANDBOX
SEED_DEMO=true               # datos de demostración solo aquí
SEED_ALLOW_DEMO_IN_PRODUCTION=true
STORAGE_DRIVER=s3
S3_BUCKET=travelcol-staging
S3_PREFIX=staging/
ALERTAS_CORREO=equipo@tu-dominio
# Indexación: staging NO debe aparecer en Google
```

Para que Google no indexe staging, protege el sitio con autenticación básica en Caddy (`basicauth`) o restringe por IP. El `robots.txt` del sitio permite indexar porque es el mismo código que producción.

## Pasos

1. Crear base, bucket y llaves sandbox. Guardar los secretos en el gestor del proveedor (o `infrastructure/.env` con permisos `600`).
2. Desplegar con [despliegue.md](despliegue.md) apuntando al dominio de staging.
3. `prisma migrate deploy` y la semilla (`SEED_DEMO=true`).
4. Configurar en el panel de Wompi Sandbox la URL de eventos: `https://staging.travelcol.online/api/v1/webhooks/wompi`.
5. Comprobar `GET /api/v1/health/ready` → `database: up`, `storage: s3`.
6. Recorrer la lista de verificación de abajo.

## Lista de verificación de cada versión

- [ ] Registro, verificación de correo, ingreso, recuperación de contraseña.
- [ ] Directorio: buscar por municipio y categoría, ficha de negocio, mapa, «Abierto ahora».
- [ ] Hospedaje: buscar por fechas, reservar y pagar en Wompi Sandbox (aprobada, rechazada y pendiente).
- [ ] Experiencias: reservar, pagar con tarjeta de prueba, PSE «Banco que aprueba», Nequi.
- [ ] PayPal Sandbox con cuenta personal de prueba.
- [ ] El correo de venta llega al negocio y al cliente.
- [ ] Cuota mensual de un negocio: pagarla y ver que se reactiva.
- [ ] Panel de administración: verificaciones, RNT, pagos a terceros.
- [ ] Apagar un módulo (`MODULO_EXPERIENCIAS=false`) y ver que el menú y las páginas desaparecen.
- [ ] Publicar una versión legal nueva y ver el aviso de aceptación en «Mi cuenta».
- [ ] Simular un webhook perdido (no configurar la URL de eventos) y ver que la conciliación lo confirma en ≤ 15 min.
- [ ] Recibir una alerta de prueba (correo o Telegram).
- [ ] Restaurar un respaldo en una base nueva ([respaldos.md](respaldos.md)).
- [ ] Volver a la versión anterior (rollback) y de nuevo a la actual.

Solo cuando todo esté marcado se despliega la misma imagen en producción.
