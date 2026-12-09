-- Planes por meses: cada negocio elige cuántos meses paga por cuota (1 a 60).
ALTER TABLE "businesses" ADD COLUMN "billing_months" SMALLINT NOT NULL DEFAULT 1;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_billing_months_check" CHECK ("billing_months" BETWEEN 1 AND 60);

-- Cada cuota guarda los meses que paga y los meses de regalo (bienvenida).
ALTER TABLE "business_invoices" ADD COLUMN "months" SMALLINT NOT NULL DEFAULT 1;
ALTER TABLE "business_invoices" ADD COLUMN "bonus_months" SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE "business_invoices" ADD CONSTRAINT "business_invoices_months_check" CHECK ("months" BETWEEN 1 AND 60 AND "bonus_months" BETWEEN 0 AND 12);

-- Ajustes manuales de la administración (sumar o restar meses).
CREATE TABLE "business_plan_adjustments" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "months" SMALLINT NOT NULL,
    "reason" VARCHAR(500) NOT NULL,
    "actor_id" UUID NOT NULL,
    "paid_before" TIMESTAMPTZ(3),
    "paid_after" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "business_plan_adjustments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "business_plan_adjustments_months_check" CHECK ("months" <> 0 AND "months" BETWEEN -60 AND 60)
);
CREATE INDEX "business_plan_adjustments_business_id_created_at_idx" ON "business_plan_adjustments"("business_id", "created_at");
ALTER TABLE "business_plan_adjustments" ADD CONSTRAINT "business_plan_adjustments_business_id_fkey"
    FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
