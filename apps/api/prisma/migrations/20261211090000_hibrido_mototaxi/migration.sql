-- Premium: un mismo negocio puede tener local físico y tienda en línea.
ALTER TABLE "subscription_plans" ADD COLUMN "hybrid_enabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "businesses" ADD COLUMN "is_hybrid" BOOLEAN NOT NULL DEFAULT false;
UPDATE "subscription_plans" SET "hybrid_enabled" = true WHERE "slug" = 'premium';

-- Nueva categoría del directorio: mototaxi y motocarguero.
INSERT INTO "business_categories" ("id", "slug", "name", "description", "icon", "sort_order")
VALUES (gen_random_uuid(), 'mototaxis-y-motocarga', 'Mototaxi y motocarguero', 'Personas que te llevan en moto o te cargan mercado, trasteos y encargos dentro del municipio y a las veredas.', 'bike', 17)
ON CONFLICT ("slug") DO NOTHING;
