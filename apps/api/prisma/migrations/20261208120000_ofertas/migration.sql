-- Ofertas: descuento porcentual con fecha de fin en experiencias y habitaciones,
-- y copia del descuento aplicado en cada reserva.
ALTER TABLE "tourism_services" ADD COLUMN "promo_percent" INTEGER, ADD COLUMN "promo_ends_at" TIMESTAMPTZ(3);
ALTER TABLE "lodging_rooms" ADD COLUMN "promo_percent" INTEGER, ADD COLUMN "promo_ends_at" TIMESTAMPTZ(3);
ALTER TABLE "bookings" ADD COLUMN "list_unit_price_cop" INTEGER, ADD COLUMN "discount_percent" INTEGER;
ALTER TABLE "lodging_bookings" ADD COLUMN "discount_percent" INTEGER;

CREATE INDEX "tourism_services_promo_ends_at_idx" ON "tourism_services"("promo_ends_at");

-- Integridad: el % va entre 5 y 70 y siempre con fecha de fin (ambos o ninguno).
ALTER TABLE "tourism_services" ADD CONSTRAINT "tourism_services_promo_check"
  CHECK ((promo_percent IS NULL AND promo_ends_at IS NULL) OR (promo_percent BETWEEN 5 AND 70 AND promo_ends_at IS NOT NULL));
ALTER TABLE "lodging_rooms" ADD CONSTRAINT "lodging_rooms_promo_check"
  CHECK ((promo_percent IS NULL AND promo_ends_at IS NULL) OR (promo_percent BETWEEN 5 AND 70 AND promo_ends_at IS NOT NULL));
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_discount_check"
  CHECK ((discount_percent IS NULL AND list_unit_price_cop IS NULL) OR (discount_percent BETWEEN 5 AND 70 AND list_unit_price_cop >= unit_price_cop));
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_discount_check"
  CHECK (discount_percent IS NULL OR discount_percent BETWEEN 5 AND 70);
