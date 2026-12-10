-- Reservas de hospedaje: tipos de habitación, calendario por noche, reservas, pagos y liquidación sin comisión.

-- CreateEnum
CREATE TYPE "LodgingPayoutStatus" AS ENUM ('NOT_DUE', 'PENDING', 'PAID');

-- AlterTable
ALTER TABLE "business_categories" ADD COLUMN     "supports_lodging" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "lodging_rooms" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "max_guests" INTEGER NOT NULL,
    "beds" VARCHAR(120) NOT NULL,
    "units" INTEGER NOT NULL,
    "base_price_cop" INTEGER NOT NULL,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lodging_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lodging_nights" (
    "room_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "price_cop" INTEGER,
    "closed" BOOLEAN NOT NULL DEFAULT false,
    "reserved_units" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lodging_nights_pkey" PRIMARY KEY ("room_id","date")
);

-- CreateTable
CREATE TABLE "lodging_bookings" (
    "id" UUID NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "user_id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "check_in" DATE NOT NULL,
    "check_out" DATE NOT NULL,
    "nights" INTEGER NOT NULL,
    "guests" INTEGER NOT NULL,
    "room_name" VARCHAR(100) NOT NULL,
    "business_name" VARCHAR(120) NOT NULL,
    "nightly_prices" JSONB NOT NULL,
    "total_cop" INTEGER NOT NULL,
    "contact_phone" VARCHAR(20) NOT NULL,
    "notes" VARCHAR(500),
    "hold_expires_at" TIMESTAMPTZ(3),
    "confirmed_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "payout_status" "LodgingPayoutStatus" NOT NULL DEFAULT 'NOT_DUE',
    "payout_fee_cop" INTEGER,
    "payout_cop" INTEGER,
    "payout_reference" VARCHAR(120),
    "payout_paid_at" TIMESTAMPTZ(3),
    "payout_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lodging_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lodging_payments" (
    "id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "reference" VARCHAR(64) NOT NULL,
    "environment" "PaymentEnvironment" NOT NULL,
    "amount_in_cents" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'COP',
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "provider_transaction_id" VARCHAR(64),
    "payment_method_type" VARCHAR(40),
    "status_message" VARCHAR(300),
    "approved_at" TIMESTAMPTZ(3),
    "last_event_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lodging_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lodging_rooms_business_id_is_active_sort_order_idx" ON "lodging_rooms"("business_id", "is_active", "sort_order");

-- CreateIndex
CREATE INDEX "lodging_nights_date_idx" ON "lodging_nights"("date");

-- CreateIndex
CREATE UNIQUE INDEX "lodging_bookings_code_key" ON "lodging_bookings"("code");

-- CreateIndex
CREATE INDEX "lodging_bookings_user_id_created_at_idx" ON "lodging_bookings"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "lodging_bookings_business_id_check_in_idx" ON "lodging_bookings"("business_id", "check_in");

-- CreateIndex
CREATE INDEX "lodging_bookings_status_hold_expires_at_idx" ON "lodging_bookings"("status", "hold_expires_at");

-- CreateIndex
CREATE INDEX "lodging_bookings_payout_status_check_in_idx" ON "lodging_bookings"("payout_status", "check_in");

-- CreateIndex
CREATE UNIQUE INDEX "lodging_payments_reference_key" ON "lodging_payments"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "lodging_payments_provider_transaction_id_key" ON "lodging_payments"("provider_transaction_id");

-- CreateIndex
CREATE INDEX "lodging_payments_booking_id_created_at_idx" ON "lodging_payments"("booking_id", "created_at");

-- AddForeignKey
ALTER TABLE "lodging_rooms" ADD CONSTRAINT "lodging_rooms_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lodging_nights" ADD CONSTRAINT "lodging_nights_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "lodging_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "lodging_rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lodging_payments" ADD CONSTRAINT "lodging_payments_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "lodging_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Restricciones de dominio.
ALTER TABLE "lodging_rooms" ADD CONSTRAINT "lodging_rooms_values_check" CHECK ("max_guests" BETWEEN 1 AND 30 AND "units" BETWEEN 1 AND 200 AND "base_price_cop" BETWEEN 10000 AND 50000000);
ALTER TABLE "lodging_nights" ADD CONSTRAINT "lodging_nights_values_check" CHECK ("reserved_units" >= 0 AND ("price_cop" IS NULL OR "price_cop" BETWEEN 10000 AND 50000000));
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_dates_check" CHECK ("check_out" > "check_in" AND "nights" BETWEEN 1 AND 30 AND "guests" >= 1 AND "total_cop" > 0);
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_payout_check" CHECK ("payout_status" <> 'PAID' OR ("payout_cop" IS NOT NULL AND "payout_fee_cop" >= 0 AND "payout_cop" = "total_cop" - "payout_fee_cop" AND "payout_reference" IS NOT NULL));

-- Hoteles y hospedajes pueden publicar habitaciones.
UPDATE "business_categories" SET "supports_lodging" = true WHERE "slug" = 'hoteles-y-hospedajes';
