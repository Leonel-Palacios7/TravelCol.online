-- Negocios virtuales: venden o atienden en línea desde su propio dominio. Cambio aditivo.
ALTER TABLE "businesses" ADD COLUMN "is_online" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "businesses_status_is_online_idx" ON "businesses"("status", "is_online");
