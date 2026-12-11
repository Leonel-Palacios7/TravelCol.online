-- CreateEnum
CREATE TYPE "AgreementKind" AS ENUM ('LICENCIA', 'PATROCINIO');

-- CreateEnum
CREATE TYPE "AgreementStatus" AS ENUM ('ACTIVE', 'CANCELLED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

ALTER TYPE "PromoExtraType" ADD VALUE 'VITRINA_INICIO';
ALTER TYPE "PromoExtraType" ADD VALUE 'VITRINA_CALENDARIO';

-- CreateTable
CREATE TABLE "promo_extra_payments" (
    "id" UUID NOT NULL,
    "extra_id" UUID NOT NULL,
    "reference" VARCHAR(64) NOT NULL,
    "environment" "PaymentEnvironment" NOT NULL,
    "amount_in_cents" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'COP',
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "provider_transaction_id" VARCHAR(64),
    "payment_method_type" VARCHAR(40),
    "status_message" VARCHAR(300),
    "created_by_id" UUID NOT NULL,
    "approved_at" TIMESTAMPTZ(3),
    "last_event_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promo_extra_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "municipal_agreements" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "kind" "AgreementKind" NOT NULL,
    "destination_id" UUID NOT NULL,
    "entity_name" VARCHAR(160) NOT NULL,
    "contact_name" VARCHAR(120),
    "contact_email" VARCHAR(254),
    "sponsor_name" VARCHAR(120),
    "sponsor_url" VARCHAR(300),
    "starts_at" DATE NOT NULL,
    "ends_at" DATE NOT NULL,
    "value_cop" INTEGER,
    "notes" VARCHAR(1000),
    "report_token" VARCHAR(64),
    "status" "AgreementStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "municipal_agreements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "promo_extra_payments_reference_key" ON "promo_extra_payments"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "promo_extra_payments_provider_transaction_id_key" ON "promo_extra_payments"("provider_transaction_id");

-- CreateIndex
CREATE INDEX "promo_extra_payments_extra_id_created_at_idx" ON "promo_extra_payments"("extra_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "municipal_agreements_code_key" ON "municipal_agreements"("code");

-- CreateIndex
CREATE UNIQUE INDEX "municipal_agreements_report_token_key" ON "municipal_agreements"("report_token");

-- CreateIndex
CREATE INDEX "municipal_agreements_destination_id_kind_status_idx" ON "municipal_agreements"("destination_id", "kind", "status");

-- AddForeignKey
ALTER TABLE "promo_extra_payments" ADD CONSTRAINT "promo_extra_payments_extra_id_fkey" FOREIGN KEY ("extra_id") REFERENCES "promo_extras"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "municipal_agreements" ADD CONSTRAINT "municipal_agreements_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

