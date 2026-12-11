-- La liquidación al hotel descuenta la comisión de TravelCol (8 %, igual en todos los planes).
-- La restricción anterior exigía payout = total − reembolso − costo pasarela y rechazaba cualquier comisión.
ALTER TABLE "lodging_bookings" DROP CONSTRAINT IF EXISTS "lodging_bookings_payout_check";
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_payout_check" CHECK ("payout_status" <> 'PAID' OR ("payout_cop" IS NOT NULL AND "payout_fee_cop" >= 0 AND "payout_cop" = "total_cop" - COALESCE("refund_cop", 0) - COALESCE("commission_cop", 0) - "payout_fee_cop" AND "payout_cop" >= 0 AND "payout_reference" IS NOT NULL));
