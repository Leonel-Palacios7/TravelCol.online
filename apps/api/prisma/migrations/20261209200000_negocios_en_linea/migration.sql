-- Negocios en línea: tiendas y servicios que venden por internet con su propio dominio.
CREATE TYPE "OnlineCoverage" AS ENUM ('MUNICIPIO', 'DEPARTAMENTO', 'NACIONAL');

ALTER TABLE "businesses"
  ADD COLUMN "is_online" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "domain" VARCHAR(253),
  ADD COLUMN "domain_token" VARCHAR(64),
  ADD COLUMN "domain_verified_at" TIMESTAMPTZ(3),
  ADD COLUMN "online_coverage" "OnlineCoverage";

CREATE UNIQUE INDEX "businesses_domain_key" ON "businesses"("domain");
CREATE INDEX "businesses_is_online_status_idx" ON "businesses"("is_online", "status");
