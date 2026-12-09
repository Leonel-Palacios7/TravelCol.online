-- Descuentos temporales en experiencias: porcentaje entre 5 y 70 y fecha de fin opcional.
ALTER TABLE "tourism_services" ADD COLUMN "discount_percent" SMALLINT;
ALTER TABLE "tourism_services" ADD COLUMN "discount_ends_at" TIMESTAMPTZ(3);
ALTER TABLE "tourism_services" ADD CONSTRAINT "tourism_services_discount_percent_check"
  CHECK ("discount_percent" IS NULL OR ("discount_percent" BETWEEN 5 AND 70));
CREATE INDEX "tourism_services_status_discount_percent_idx" ON "tourism_services"("status", "discount_percent");
