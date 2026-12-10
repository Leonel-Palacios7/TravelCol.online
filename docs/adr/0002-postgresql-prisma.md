# ADR 0002: PostgreSQL 18 con Prisma y reglas de integridad en la base

- Estado: aceptada (28-oct-2026)

## Contexto
Reservas, pagos y contabilidad requieren integridad aun si un error de aplicación o una consulta manual se salta las validaciones.

## Decisión
PostgreSQL 18 y Prisma 7 con migraciones versionadas. Las reglas críticas viven también en la base, en SQL dentro de las migraciones: `CHECK (reserved_count <= capacity)`, montos no negativos, índice único parcial que impide dos pagos aprobados por reserva y un trigger que vuelve inmutable el libro contable. Solo se usa `prisma migrate deploy` (no destructivo) fuera de desarrollo.

## Consecuencias
- Las pruebas de integración corren contra PostgreSQL real, no contra simulaciones.
- Parte del modelo no se ve en `schema.prisma`; está documentado en [modelo-de-datos.md](../modelo-de-datos.md).
- Las migraciones deben ser aditivas para permitir rollback ([despliegue.md](../despliegue.md)).

## Actualización (diciembre de 2026)

Se pasó de PostgreSQL 16 y Prisma 6 a **PostgreSQL 18 y Prisma 7**:

- El cliente se genera con el generador `prisma-client` en `apps/api/src/generated/prisma` (TypeScript, `moduleFormat = "cjs"`) y se compila junto con la API. Ya no vive en `node_modules/@prisma/client`, así que los imports apuntan a esa carpeta.
- Prisma 7 no trae motor en Rust: se conecta con el adaptador `@prisma/adapter-pg` (`src/common/prisma-client.factory.ts`). El pool usa un límite de espera de 5 s, como Prisma 6, y `DATABASE_POOL_MAX` (10 por defecto).
- La URL de la base y la semilla se configuran en `apps/api/prisma.config.ts`; Prisma ya no lee `.env` por su cuenta.
- PostgreSQL 18 guarda los datos en `/var/lib/postgresql/18/docker`; los compose montan `/var/lib/postgresql`. Un volumen de la versión 16 no sirve: para migrar datos existentes se hace `pg_dump` en la 16 y `pg_restore` en la 18 (ver [respaldos.md](../respaldos.md)).
