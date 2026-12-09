-- RNT obligatorio para hoteles y hospedajes (Ley 2068 de 2020, art. 38).
ALTER TABLE "businesses" ADD COLUMN "rnt_number" VARCHAR(10);
ALTER TABLE "businesses" ADD COLUMN "rnt_verified_at" TIMESTAMPTZ(3);
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_rnt_number_check" CHECK ("rnt_number" IS NULL OR "rnt_number" ~ '^[0-9]{4,10}$');
-- Los hoteles de demostración (no reales) quedan habilitados para poder probar el flujo.
UPDATE "businesses" b SET "rnt_verified_at" = now()
  FROM "business_categories" c
 WHERE b."category_id" = c."id" AND c."supports_lodging" AND b."is_demo";
