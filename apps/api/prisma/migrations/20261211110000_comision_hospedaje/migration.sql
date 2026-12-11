-- Comisión de hospedaje para hoteles sin plan pago (las reservas anteriores quedan en 0 %).
ALTER TABLE "lodging_bookings" ADD COLUMN "commission_bps" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "lodging_bookings" ADD COLUMN "commission_cop" INTEGER;
