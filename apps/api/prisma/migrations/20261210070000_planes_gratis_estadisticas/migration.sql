-- Tres planes para competir: Gratis, Destacado (recomendado) y Premium.
-- El plan Gratis vale 0: el precio puede ser 0 (nunca negativo).
ALTER TABLE "subscription_plans" DROP CONSTRAINT "subscription_plans_price_chk";
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_price_chk" CHECK ("price_cop" >= 0);

ALTER TABLE "subscription_plans"
  ADD COLUMN "max_photos" INTEGER NOT NULL DEFAULT 12,
  ADD COLUMN "stats_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "links_enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "name_en" VARCHAR(60),
  ADD COLUMN "description_en" VARCHAR(300);

-- Un negocio del plan Gratis está publicado sin fecha de pago (paid_through NULL).
ALTER TABLE "businesses" DROP CONSTRAINT "businesses_active_paid_chk";

-- Visitas y clics por día.
CREATE TABLE "business_stat_days" (
  "business_id" UUID NOT NULL,
  "day" DATE NOT NULL,
  "views" INTEGER NOT NULL DEFAULT 0,
  "whatsapp" INTEGER NOT NULL DEFAULT 0,
  "calls" INTEGER NOT NULL DEFAULT 0,
  "directions" INTEGER NOT NULL DEFAULT 0,
  "website" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "business_stat_days_pkey" PRIMARY KEY ("business_id", "day"),
  CONSTRAINT "business_stat_days_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Bases existentes: el plan Básico deja de ofrecerse (quien lo tiene lo conserva).
UPDATE "subscription_plans" SET "is_active" = false WHERE "slug" = 'basico';
UPDATE "subscription_plans" SET "price_cop" = 29900, "max_photos" = 15, "stats_enabled" = true, "is_featured" = true, "sort_order" = 2 WHERE "slug" = 'destacado';
UPDATE "subscription_plans" SET "price_cop" = 79900, "max_photos" = 40, "stats_enabled" = true, "is_featured" = true, "sort_order" = 3 WHERE "slug" = 'premium';
INSERT INTO "subscription_plans" ("id", "slug", "name", "description", "price_cop", "features", "is_featured", "max_photos", "stats_enabled", "links_enabled", "name_en", "description_en", "sort_order", "is_active")
VALUES (gen_random_uuid(), 'gratis', 'Gratis', 'Tu vitrina en el directorio, gratis para siempre: lo esencial para que te encuentren.', 0, ARRAY[]::TEXT[], false, 3, false, false, 'Free', 'Your storefront in the directory, free forever: the essentials so people find you.', 1, true)
ON CONFLICT ("slug") DO NOTHING;
