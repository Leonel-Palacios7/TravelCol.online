-- Logo propio del negocio (se muestra solo con planes que lo incluyen: Premium).
ALTER TABLE "businesses" ADD COLUMN "logo_key" VARCHAR(300);

ALTER TABLE "subscription_plans" ADD COLUMN "logo_enabled" BOOLEAN NOT NULL DEFAULT false;

UPDATE "subscription_plans" SET "logo_enabled" = true WHERE "slug" = 'premium';
