-- CreateEnum
CREATE TYPE "PromoExtraType" AS ENUM ('IMPULSO_TEMPORADA', 'EVENTO_DESTACADO');

-- CreateEnum
CREATE TYPE "PromoExtraStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'CANCELLED');



-- CreateTable
CREATE TABLE "promo_extras" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "type" "PromoExtraType" NOT NULL,
    "business_id" UUID,
    "event_id" UUID,
    "destination_id" UUID NOT NULL,
    "requested_by_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "weeks" INTEGER NOT NULL DEFAULT 1,
    "price_cop" INTEGER NOT NULL,
    "status" "PromoExtraStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "paid_at" TIMESTAMPTZ(3),
    "payment_method" VARCHAR(40),
    "payment_reference" VARCHAR(120),
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "promo_extras_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "promo_extras_code_key" ON "promo_extras"("code");

-- CreateIndex
CREATE INDEX "promo_extras_type_status_starts_at_ends_at_idx" ON "promo_extras"("type", "status", "starts_at", "ends_at");

-- CreateIndex
CREATE INDEX "promo_extras_requested_by_id_created_at_idx" ON "promo_extras"("requested_by_id", "created_at");

-- CreateIndex
CREATE INDEX "promo_extras_status_created_at_idx" ON "promo_extras"("status", "created_at");

-- AddForeignKey
ALTER TABLE "promo_extras" ADD CONSTRAINT "promo_extras_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_extras" ADD CONSTRAINT "promo_extras_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_extras" ADD CONSTRAINT "promo_extras_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_extras" ADD CONSTRAINT "promo_extras_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

