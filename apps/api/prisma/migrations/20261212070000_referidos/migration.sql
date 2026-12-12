-- Referidos: el negocio que trae a otro que paga un plan gana meses de regalo.
ALTER TABLE "businesses" ADD COLUMN "referral_code" VARCHAR(12);
ALTER TABLE "businesses" ADD COLUMN "referred_by_id" UUID;
ALTER TABLE "businesses" ADD COLUMN "referral_rewarded_at" TIMESTAMPTZ(3);
ALTER TABLE "businesses" ADD COLUMN "referral_credit_months" INTEGER NOT NULL DEFAULT 0;

-- Código para los negocios que ya existen (8 caracteres, derivado del id: único mientras el id lo sea).
UPDATE "businesses" SET "referral_code" = upper(substr(md5("id"::text), 1, 8)) WHERE "referral_code" IS NULL;

CREATE UNIQUE INDEX "businesses_referral_code_key" ON "businesses"("referral_code");
CREATE INDEX "businesses_referred_by_id_idx" ON "businesses"("referred_by_id");
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_referred_by_id_fkey" FOREIGN KEY ("referred_by_id") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- Un negocio no puede ser su propio referido.
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_referral_self_chk" CHECK ("referred_by_id" IS NULL OR "referred_by_id" <> "id");
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_referral_credit_chk" CHECK ("referral_credit_months" >= 0);

-- Los meses de regalo de una cuota pueden sumar bienvenida (1) + plan anual (1) + referidos acumulados (hasta 12).
-- La restricción anterior permitía solo 0 o 1 y hacía fallar el primer pago de un plan de 12 meses o más.
ALTER TABLE "business_invoices" DROP CONSTRAINT IF EXISTS "business_invoices_bonus_chk";
ALTER TABLE "business_invoices" ADD CONSTRAINT "business_invoices_bonus_chk" CHECK ("bonus_months" BETWEEN 0 AND 24);
