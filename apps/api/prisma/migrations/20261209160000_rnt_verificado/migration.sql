-- Ley 2068 de 2020, art. 38: las habitaciones solo se venden cuando la administración verifica el certificado de RNT.
ALTER TABLE "businesses" ADD COLUMN "rnt_verified_at" TIMESTAMPTZ(3);
-- Los hoteles de demostración (no reales) quedan habilitados para poder probar el flujo.
UPDATE "businesses" b SET "rnt_verified_at" = now()
  FROM "business_categories" c
 WHERE b."category_id" = c."id" AND c."supports_lodging" AND b."is_demo" AND b."rnt_number" IS NOT NULL;
