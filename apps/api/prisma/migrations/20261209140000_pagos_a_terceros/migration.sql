-- Pago directo a negocios y proveedores con Wompi Pagos a terceros (pedido de Leonel, 8-dic-2026).
-- CreateEnum
CREATE TYPE "PayoutMethod" AS ENUM ('BANK', 'NEQUI', 'DAVIPLATA');

-- CreateEnum
CREATE TYPE "PayoutAccountStatus" AS ENUM ('PENDING_REVIEW', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('SCHEDULED', 'SENT', 'PAID', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "provider_settlements" ALTER COLUMN "created_by_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "payout_accounts" (
    "id" UUID NOT NULL,
    "provider_id" UUID,
    "business_id" UUID,
    "method" "PayoutMethod" NOT NULL,
    "bank_id" VARCHAR(64) NOT NULL,
    "bank_name" VARCHAR(80) NOT NULL,
    "account_type" VARCHAR(20) NOT NULL,
    "account_number_sealed" TEXT NOT NULL,
    "account_last4" VARCHAR(4) NOT NULL,
    "holder_name" VARCHAR(120) NOT NULL,
    "legal_id_type" VARCHAR(5) NOT NULL,
    "legal_id_sealed" TEXT NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "status" "PayoutAccountStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "review_notes" VARCHAR(300),
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payout_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payouts" (
    "id" UUID NOT NULL,
    "reference" VARCHAR(64) NOT NULL,
    "account_id" UUID NOT NULL,
    "settlement_id" UUID,
    "lodging_booking_id" UUID,
    "amount_cop" INTEGER NOT NULL,
    "fee_cop" INTEGER NOT NULL DEFAULT 0,
    "status" "PayoutStatus" NOT NULL DEFAULT 'SCHEDULED',
    "due_at" TIMESTAMPTZ(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "wompi_payout_id" VARCHAR(64),
    "wompi_transaction_id" VARCHAR(64),
    "failure_reason" VARCHAR(300),
    "sent_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payout_accounts_provider_id_key" ON "payout_accounts"("provider_id");

-- CreateIndex
CREATE UNIQUE INDEX "payout_accounts_business_id_key" ON "payout_accounts"("business_id");

-- CreateIndex
CREATE INDEX "payout_accounts_status_idx" ON "payout_accounts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "payouts_reference_key" ON "payouts"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "payouts_settlement_id_key" ON "payouts"("settlement_id");

-- CreateIndex
CREATE UNIQUE INDEX "payouts_lodging_booking_id_key" ON "payouts"("lodging_booking_id");

-- CreateIndex
CREATE UNIQUE INDEX "payouts_wompi_payout_id_key" ON "payouts"("wompi_payout_id");

-- CreateIndex
CREATE INDEX "payouts_status_due_at_idx" ON "payouts"("status", "due_at");

-- AddForeignKey
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "provider_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "payout_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "provider_settlements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_lodging_booking_id_fkey" FOREIGN KEY ("lodging_booking_id") REFERENCES "lodging_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Cada cuenta pertenece exactamente a un proveedor o a un negocio.
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_owner_chk" CHECK (num_nonnulls("provider_id", "business_id") = 1);
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_last4_chk" CHECK ("account_last4" ~ '^[0-9]{1,4}$');
-- Cada transferencia paga exactamente una liquidación o una reserva de hospedaje, por un valor positivo.
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_target_chk" CHECK (num_nonnulls("settlement_id", "lodging_booking_id") = 1);
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_amount_chk" CHECK ("amount_cop" > 0 AND "fee_cop" >= 0);
