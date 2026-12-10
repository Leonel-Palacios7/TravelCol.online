# Manual de operación

Qué revisar a diario, cómo reaccionar ante incidentes y qué interruptores hay. Para desplegar ver [despliegue.md](despliegue.md); para respaldos, [respaldos.md](respaldos.md).

## Procesos

| Proceso | Comando | Notas |
|---|---|---|
| API | `node dist/main.js` con `JOBS_ENABLED=false` | Se puede escalar a varias réplicas |
| Worker | `node dist/worker.js` | **Una** réplica. Ejecuta las tareas programadas con candado en PostgreSQL |
| Web | `next start` | Lee `MODULO_*` y `EMPRESA_*` en cada petición |

## Tareas programadas (worker)

| Tarea | Frecuencia | Qué hace |
|---|---|---|
| expirar-reservas / expirar-hospedaje | 1 min | Libera cupos apartados sin pago |
| despachar-correo | 30 s | Envía la bandeja de salida (`email_outbox`) |
| pagos-a-terceros | 5 min | Programa y envía transferencias a negocios y anfitriones |
| completar-reservas | 10 min | Marca como completadas las reservas pasadas |
| **conciliar-pagos** | 15 min | Pregunta a Wompi por los pagos pendientes hace más de 30 min (cubre webhooks perdidos) |
| **vigilancia** | 30 min | Alerta si hay pagos pendientes hace más de 2 h o correos que no salen |
| facturar-negocios | 1 h | Emite cuotas, marca vencidas y suspende morosos tras los días de gracia |
| tiempo-respuesta, purgar-sesiones | 6 h | Métricas de respuesta y limpieza |

Si una tarea falla, se envía una alerta «Falló la tarea …».

## Alertas

Siempre llegan como notificación interna a ADMIN y SUPPORT. Además:

- **Correo**: `ALERTAS_CORREO=equipo@dominio` (usa el mismo proveedor SMTP).
- **Telegram**: crea un bot con @BotFather, agrégalo a un grupo y define `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID`.
- **Slack, Discord, Google Chat o Teams**: crea un webhook entrante en el canal y ponlo en `OPS_ALERT_WEBHOOK_URL`.

La misma alerta no se repite antes de 1 hora. Alertas que existen:

| Alerta | Nivel | Qué hacer |
|---|---|---|
| Webhook de Wompi con firma inválida | crítica | Si es una sola, puede ser ruido. Si se repite: verificar `WOMPI_EVENTS_SECRET` en el panel de Wompi; si coincide, revisar IPs de origen (posible fraude) |
| Discrepancia de pago | crítica | Importe, moneda o transacción no coinciden. La reserva queda marcada «requiere atención»: revisar en Wompi y decidir manualmente. **No** confirmar a ciegas |
| Pagos pendientes hace más de 2 h | aviso | Ver `/admin/pagos`. Si Wompi dice aprobado y aquí sigue pendiente, la conciliación debería resolverlo; si no, revisar llaves privadas |
| Correos que no salen | aviso | Revisar `MAIL_DRIVER`, `SMTP_URL` o `MAIL_API_KEY` y la columna `last_error` de `email_outbox`. Con Resend/Postmark, un error 4xx (p. ej. correo mal escrito o dominio sin verificar) marca el correo como fallido sin reintentar |
| Falló la tarea X | crítica | Revisar los registros del worker |

## Monitoreo externo

Configura un monitor gratuito (UptimeRobot, Better Stack, Healthchecks) contra:

- `GET https://api.tu-dominio/api/v1/health/ready` cada 1–5 min. Responde 503 si la base o el almacenamiento fallan. El campo `stalePendingPayments` debe ser 0.
- `GET https://tu-dominio/` para la web.

## Interruptores de módulos

Permiten lanzar por etapas (por ejemplo, primero solo el directorio) sin tocar código. Deben tener el **mismo valor en la API y en la web**.

| Variable | Al ponerla en `false` |
|---|---|
| `MODULO_EXPERIENCIAS` | La API responde 404 en catálogo, reservas y panel de anfitrión; la web oculta el menú, las secciones del inicio, el sitemap y las páginas de experiencias |
| `MODULO_HOSPEDAJE` | Sin reservas de habitaciones (la ficha del hotel sigue con su contacto) |
| `MODULO_PAYPAL` | Desaparece el botón de PayPal; solo Wompi |

Los webhooks de pago **nunca** se bloquean, para que un pago en curso pueda confirmarse aunque el módulo se apague. Reinicia API y web después de cambiar un valor.

## Documentos legales nuevos

1. Redactar la nueva versión en `apps/api/prisma/legal-docs.ts` y subir `LEGAL_VERSION` y `LEGAL_PUBLISHED_AT`.
2. Ejecutar la semilla (`pnpm --filter @travelcol/api db:seed`), que crea la versión sin borrar las anteriores.
3. Desde ese momento, cada usuario ve en «Mi cuenta» el aviso «Actualizamos nuestras condiciones» hasta aceptarlas. Cada aceptación queda en `consent_records` (usuario, versión, fecha, IP cifrada).

## Datos de la empresa

`EMPRESA_RAZON_SOCIAL`, `EMPRESA_NIT`, `EMPRESA_RNT`, `EMPRESA_DIRECCION` (web y API). El pie de página los muestra cuando al menos razón social y NIT están definidos. `GET /api/v1/config/publica` los expone para apps.

## Archivos

`STORAGE_DRIVER=local` (disco) o `s3` (Amazon S3, Cloudflare R2, MinIO). El bucket debe ser **privado**: la API sirve las fotos públicas y protege los documentos privados. Para migrar de disco a bucket: copiar la carpeta `STORAGE_DIR` al bucket manteniendo las rutas (`public/…`, `private/…`), por ejemplo con `rclone copy ./storage r2:travelcol/`, y luego cambiar la variable.

## Analítica

Opcional y sin cookies: `NEXT_PUBLIC_ANALYTICS_PROVIDER` (`plausible` o `umami`), `NEXT_PUBLIC_ANALYTICS_SRC` y `NEXT_PUBLIC_ANALYTICS_SITE_ID`. La CSP permite ese origen automáticamente. Mencionarla en la política de privacidad.

## Incidente: checklist rápido

1. ¿`/health/ready` responde? Si no: base de datos o almacenamiento.
2. ¿El worker está vivo? Sin worker no hay correos, conciliación ni expiración de cupos.
3. ¿Wompi está caído? Ver estado en su panel. Los pagos quedan pendientes y la conciliación los resuelve al volver.
4. Si hay que frenar ventas de una parte: apagar su módulo.
5. Registrar qué pasó, cuándo y qué se hizo (Ley 1581: si hubo exposición de datos personales, reportar a la SIC).

## Correo

Tres formas de enviar, todas con la misma bandeja de salida y reintentos (hasta 5):

| `MAIL_DRIVER` | Necesita | Nota |
|---|---|---|
| `resend` | `MAIL_API_KEY=re_…` | API HTTP, sin SMTP. Verifica el dominio en Resend (SPF y DKIM) |
| `postmark` | `MAIL_API_KEY` (token de servidor) | Stream `outbound` (transaccional) |
| `smtp` | `SMTP_URL` | Cualquier proveedor con SMTP (Amazon SES, Brevo, Google Workspace) |

En todos los casos `MAIL_FROM` debe usar un dominio verificado, con SPF, DKIM y una política DMARC publicada.
