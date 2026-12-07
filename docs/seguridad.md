# Seguridad

> **Alcance de esta evaluación.** Lo que sigue es una autoevaluación del equipo de desarrollo, orientada a OWASP ASVS 5.0 (nivel 2), el marco pedido en el encargo, y al OWASP Top 10 (2021), respaldada por pruebas automatizadas. **No es una auditoría de seguridad.** No se ha hecho una prueba de penetración ni una revisión externa, y ambas son requisito antes de operar con dinero real ([brecha-a-produccion.md](brecha-a-produccion.md)).

## Matriz de controles

| Capítulo ASVS 5.0 | Control implementado | Evidencia |
|---|---|---|
| V6 Autenticación | Contraseñas con Argon2id (19 MiB, t=2), mínimo 10 caracteres con letra y número, máximo 128. Rehash automático si cambian los parámetros | `auth.service.ts`, `passwordSchema` |
| V6 Autenticación | Bloqueo de 15 min tras 5 intentos fallidos; mensaje genérico; hash ficticio para igualar tiempos cuando el correo no existe | integración «bloquea tras 5 intentos» |
| V6 Autenticación (recuperación) | Token aleatorio de un solo uso con vencimiento, guardado como hash; la respuesta no revela si el correo existe; al restablecer se cierran las demás sesiones | integración «recuperación no revela…» |
| V7 Gestión de sesiones | Token opaco de 256 bits en cookie `tc_session` HttpOnly, SameSite=Lax, Secure en producción. La base guarda solo su SHA-256. Vence en 7 días (configurable); revocación en servidor al salir, al suspender y al cambiar rol | integración «logout revoca…», «cuenta suspendida…» |
| V3 Seguridad del frontend web | Nada sensible en `localStorage` ni `sessionStorage` | E2E seguridad |
| V8 Autorización | Guardias globales: todo endpoint es privado salvo `@Public()`; roles por decorador; propiedad verificada en cada consulta (responde 404 para no revelar existencia) | [permisos.md](permisos.md); 10 pruebas de integración de permisos |
| V3 Seguridad del frontend web (CSRF) | Doble envío: cookie `tc_csrf` + cabecera `X-CSRF-Token` comparadas en tiempo constante en toda mutación; además SameSite=Lax y CORS con lista de orígenes | integración y E2E CSRF |
| V1 Codificación y saneamiento / V2 Validación | Esquemas Zod estrictos compartidos (rechazan campos desconocidos como `role` o `totalCop`); Prisma con consultas parametrizadas; React escapa la salida | integración «impide elevar privilegios», «ignora importes del cliente» |
| V11 Criptografía | `crypto.randomBytes` para tokens; SHA-256 para firmas Wompi; comparación `timingSafeEqual`; HSTS en producción; TLS por Caddy | unitarias de firmas |
| V16 Registro de seguridad y manejo de errores | JSON con pino; se redactan cookies, `Authorization`, `X-CSRF-Token`, `X-Event-Checksum` y `Set-Cookie`; IP guardada como hash con sal (`IP_HASH_SALT`); auditoría de acciones administrativas | `app.module.ts`, tabla `audit_logs` |
| V14 Protección de datos | Exportación de datos personales y solicitud de supresión (Ley 1581); documentos privados fuera de la carpeta pública y servidos solo a dueño y administración | E2E/integración de archivos |
| V12 Comunicación segura | HTTPS obligatorio en el despliegue de referencia; cookies `Secure` en producción | `Caddyfile` |
| V15 Codificación y arquitectura segura | Sin `eval`; dependencias fijadas en `pnpm-lock.yaml` | CI |
| V2 Validación y lógica de negocio | Precio, comisión y total calculados solo en el servidor; inventario con `UPDATE` condicional y CHECK; confirmación de pago solo por webhook firmado (nunca por la URL de retorno); máquinas de estado que no retroceden; libro contable de solo inserción por trigger | integración de reservas y pagos |
| V5 Manejo de archivos | Tipo real por firma binaria (no por extensión ni `Content-Type`); máximo 5 MB fotos y 10 MB documentos; PDF con JavaScript o acciones rechazado; nombres aleatorios; `Content-Disposition` y `nosniff` | integración de archivos |
| V4 API y servicios web | Limitador global (120 por minuto por IP) y estricto en autenticación (10 por minuto), compartido entre réplicas vía Valkey (`REDIS_URL`, obligatoria en producción); tamaño de cuerpo limitado; errores sin trazas en producción; Swagger desactivado en producción | `env.ts`, verificación Docker |
| V13 Configuración | Variables validadas al iniciar (la API no arranca sin llaves Wompi ni sal); cabeceras con Helmet en la API y CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` en la web; contenedores sin root | E2E «cabeceras de seguridad», verificación Docker |

## Pagos (resumen)

- La llave privada y el secreto de eventos de Wompi viven solo en la API, nunca en la web ni en el navegador. La web recibe la firma de integridad ya calculada.
- Cada evento se verifica con su checksum, se guarda con una clave idempotente y se compara con el importe y la moneda esperados. Un evento con firma inválida queda registrado como evidencia y no cambia nada.
- Con `WOMPI_VERIFY_WITH_API=true`, el estado se vuelve a consultar en la API de Wompi antes de confirmar.
- La plataforma no recibe ni almacena datos de tarjetas: el pago ocurre en el checkout de Wompi.

Detalle en [pagos-wompi.md](pagos-wompi.md) y [flujo-reservas-y-pagos.md](flujo-reservas-y-pagos.md).

## Autenticación reforzada (diciembre de 2026)

- **Verificación en dos pasos (TOTP, RFC 6238)** para cualquier usuario desde *Mi cuenta → Seguridad*, y **obligatoria para ADMIN y SUPPORT**: sin ella la API responde 403 `MFA_ENROLLMENT_REQUIRED` en todo el panel y la web los lleva a activarla. El personal no puede desactivarla.
- El ingreso con segundo factor es en dos pasos: la contraseña correcta no abre sesión, solo crea un desafío de 5 minutos en una cookie `HttpOnly`, `SameSite=Strict`, limitada a `/api/v1/auth/mfa`.
- El secreto TOTP se guarda cifrado con AES-256-GCM (`MFA_ENCRYPTION_KEY`); un código aceptado no se puede reutilizar; 5 códigos fallidos bloquean la cuenta 15 minutos, igual que la contraseña.
- 10 códigos de recuperación de un solo uso, guardados como SHA-256 y mostrados una sola vez. Activar el factor cierra las demás sesiones.
- **Contraseñas filtradas**: registro y restablecimiento consultan Have I Been Pwned con k-anonimato (solo los 5 primeros caracteres del SHA-1, con relleno).
- Pendiente: llaves de acceso (*passkeys*, WebAuthn) como alternativa sin contraseña.

## Navegador y archivos (diciembre de 2026)

- **CSP estricta con nonce por petición** (`apps/web/src/proxy.ts`): `script-src 'self' 'nonce-…' 'strict-dynamic'`, sin `'unsafe-inline'` para scripts. Next.js aplica el nonce a sus propios scripts; por eso todas las páginas se renderizan por petición (`connection()` en el layout raíz). Los estilos conservan `'unsafe-inline'` porque React escribe atributos `style`. Las pruebas E2E verifican que el nonce cambia en cada petición, que todos los scripts lo llevan y que no hay violaciones en la consola.
- Cabeceras adicionales: `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Permissions-Policy` más restrictiva y HSTS de 2 años con `preload`.
- **Fotos re-codificadas con `sharp`** (`apps/api/src/modules/storage/image-sanitizer.ts`): se eliminan EXIF, XMP e IPTC (incluida la ubicación GPS), se aplica la orientación, se limita a 2560 px y se rechazan imágenes corruptas o "bombas" de descompresión. Aplica a las fotos de servicios y a los documentos de proveedor en JPG/PNG.

## Cadena de suministro y CI

Controles automáticos que corren en cada PR (y algunos cada semana aunque no haya cambios):

| Control | Herramienta | Dónde | Qué detiene |
|---|---|---|---|
| Análisis estático (SAST) de TypeScript y de los workflows | CodeQL, consultas `security-extended` | `seguridad.yml` | Alertas en *Code scanning* |
| Secretos filtrados en todo el historial | gitleaks | `seguridad.yml` | Falla el PR |
| Dependencias nuevas con vulnerabilidades altas o licencias GPL/AGPL/SSPL | Dependency Review | `seguridad.yml` | Falla el PR |
| Vulnerabilidades altas o críticas en dependencias de producción | `pnpm audit --prod --audit-level high` | `ci.yml` | Falla el PR |
| Inventario de componentes de cada imagen (SBOM CycloneDX) | Syft | `ci.yml` | Se guarda como artefacto |
| Vulnerabilidades críticas con parche en las imágenes Docker | Grype | `ci.yml` | Falla el PR y publica SARIF |
| Prácticas del repositorio (ramas protegidas, permisos, acciones fijadas) | OpenSSF Scorecard | `scorecard.yml` | Alertas en *Code scanning* |
| Actualizaciones | Dependabot (npm semanal, acciones y Docker mensual) | `dependabot.yml` | PRs automáticos |

Reglas de los workflows: todas las acciones están fijadas por SHA de commit (con la versión en comentario, que Dependabot mantiene), permisos mínimos por job (`contents: read` por defecto) y `persist-credentials: false` en los checkouts.

Parches de dependencias transitivas vigentes (`overrides` en `pnpm-workspace.yaml`): multer, js-yaml, deepmerge-ts, cross-spawn (vía argon2 → cross-env) y effect (vía prisma). Se retiran cuando el paquete padre incluya la versión corregida.

## Pendientes conocidos

| Pendiente | Riesgo | Propuesta |
|---|---|---|
| Sin escaneo antivirus de documentos | Un PDF malicioso que pase la validación | ClamAV o servicio equivalente antes de guardar |
| Sin prueba de penetración | Fallas no cubiertas por las pruebas | Contratar revisión externa antes del lanzamiento |
| Sin monitoreo ni alertas | Incidentes detectados tarde | Centralizar registros y alertar sobre eventos `INVALID_SIGNATURE`, `MISMATCH` y pagos pendientes antiguos |

## Reportar una vulnerabilidad

Define un buzón (por ejemplo `seguridad@<dominio>`) y publícalo en `/.well-known/security.txt` antes del lanzamiento.
