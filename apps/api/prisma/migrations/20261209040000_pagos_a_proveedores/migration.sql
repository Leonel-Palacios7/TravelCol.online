-- CreateEnum
CREATE TYPE "PayoutAccountType" AS ENUM ('AHORROS', 'CORRIENTE', 'DEPOSITO_ELECTRONICO');
-- CreateEnum
CREATE TYPE "PayoutAccountStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
-- CreateEnum
CREATE TYPE "PayoutLegalIdType" AS ENUM ('CC', 'CE', 'NIT', 'PP');
-- CreateEnum
CREATE TYPE "PayoutPersonType" AS ENUM ('NATURAL', 'JURIDICA');
-- CreateEnum
CREATE TYPE "DisbursementStatus" AS ENUM ('WAITING_ACCOUNT', 'QUEUED', 'SENT', 'PAID', 'FAILED', 'MANUAL', 'CANCELLED');
-- CreateTable
CREATE TABLE "payout_accounts" (
    "id" UUID NOT NULL,
    "provider_id" UUID,
    "business_id" UUID,
    "bank_code" VARCHAR(10) NOT NULL,
    "bank_name" VARCHAR(80) NOT NULL,
    "account_type" "PayoutAccountType" NOT NULL,
    "account_number_enc" TEXT NOT NULL,
    "account_last4" VARCHAR(4) NOT NULL,
    "holder_name" VARCHAR(120) NOT NULL,
    "holder_email" VARCHAR(254) NOT NULL,
    "person_type" "PayoutPersonType" NOT NULL,
    "legal_id_type" "PayoutLegalIdType" NOT NULL,
    "legal_id_enc" TEXT NOT NULL,
    "legal_id_last4" VARCHAR(4) NOT NULL,
    "status" "PayoutAccountStatus" NOT NULL DEFAULT 'PENDING',
    "review_notes" VARCHAR(500),
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "payout_accounts_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "disbursements" (
    "id" UUID NOT NULL,
    "reference" VARCHAR(64) NOT NULL,
    "provider_id" UUID,
    "business_id" UUID,
    "booking_id" UUID,
    "lodging_booking_id" UUID,
    "gross_cop" INTEGER NOT NULL,
    "fee_cop" INTEGER NOT NULL DEFAULT 0,
    "amount_cop" INTEGER NOT NULL,
    "status" "DisbursementStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" SMALLINT NOT NULL DEFAULT 0,
    "wompi_payout_id" VARCHAR(64),
    "wompi_tx_id" VARCHAR(64),
    "last_error" VARCHAR(300),
    "account_last4" VARCHAR(4),
    "bank_name" VARCHAR(80),
    "manual_reference" VARCHAR(120),
    "settlement_id" UUID,
    "sent_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "next_attempt_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "disbursements_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE UNIQUE INDEX "payout_accounts_provider_id_key" ON "payout_accounts"("provider_id");
-- CreateIndex
CREATE UNIQUE INDEX "payout_accounts_business_id_key" ON "payout_accounts"("business_id");
-- CreateIndex
CREATE INDEX "payout_accounts_status_updated_at_idx" ON "payout_accounts"("status", "updated_at");
-- CreateIndex
CREATE UNIQUE INDEX "disbursements_reference_key" ON "disbursements"("reference");
-- CreateIndex
CREATE UNIQUE INDEX "disbursements_booking_id_key" ON "disbursements"("booking_id");
-- CreateIndex
CREATE UNIQUE INDEX "disbursements_lodging_booking_id_key" ON "disbursements"("lodging_booking_id");
-- CreateIndex
CREATE UNIQUE INDEX "disbursements_settlement_id_key" ON "disbursements"("settlement_id");
-- CreateIndex
CREATE INDEX "disbursements_status_next_attempt_at_idx" ON "disbursements"("status", "next_attempt_at");
-- CreateIndex
CREATE INDEX "disbursements_provider_id_created_at_idx" ON "disbursements"("provider_id", "created_at");
-- CreateIndex
CREATE INDEX "disbursements_business_id_created_at_idx" ON "disbursements"("business_id", "created_at");
-- AddForeignKey
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "provider_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "provider_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_lodging_booking_id_fkey" FOREIGN KEY ("lodging_booking_id") REFERENCES "lodging_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- Reglas de integridad: cada cuenta y cada pago pertenecen a un proveedor O a un negocio.
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_owner_check" CHECK (("provider_id" IS NULL) <> ("business_id" IS NULL));
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_owner_check" CHECK (("provider_id" IS NULL) <> ("business_id" IS NULL));
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_source_check" CHECK (("booking_id" IS NULL) <> ("lodging_booking_id" IS NULL));
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_amounts_check" CHECK ("gross_cop" >= 0 AND "fee_cop" >= 0 AND "amount_cop" >= 0 AND "amount_cop" <= "gross_cop");
