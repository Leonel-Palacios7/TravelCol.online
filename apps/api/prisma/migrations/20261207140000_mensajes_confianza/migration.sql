-- CreateEnum
CREATE TYPE "BusinessVerificationDocType" AS ENUM ('RUT', 'CAMARA_COMERCIO', 'RNT');

-- CreateEnum
CREATE TYPE "BusinessReportReason" AS ENUM ('WRONG_INFO', 'CLOSED', 'FRAUD', 'OVERCHARGE', 'INAPPROPRIATE', 'ILLEGAL', 'OTHER');

-- CreateEnum
CREATE TYPE "BusinessReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "response_minutes" INTEGER,
ADD COLUMN     "response_rate" INTEGER,
ADD COLUMN     "verified_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "business_conversations" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "traveler_id" UUID NOT NULL,
    "last_message_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_message_preview" VARCHAR(140) NOT NULL DEFAULT '',
    "traveler_read_at" TIMESTAMPTZ(3),
    "owner_read_at" TIMESTAMPTZ(3),
    "first_traveler_message_at" TIMESTAMPTZ(3),
    "first_owner_reply_at" TIMESTAMPTZ(3),
    "blocked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_messages" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "from_owner" BOOLEAN NOT NULL,
    "body" VARCHAR(2000) NOT NULL,
    "has_link" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_verification_docs" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "type" "BusinessVerificationDocType" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "original_name" VARCHAR(200) NOT NULL,
    "mime_type" VARCHAR(60) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "review_notes" VARCHAR(500),
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_verification_docs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_reports" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "reason" "BusinessReportReason" NOT NULL,
    "details" VARCHAR(1000) NOT NULL,
    "status" "BusinessReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution_note" VARCHAR(500),
    "resolved_by_id" UUID,
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "business_conversations_traveler_id_last_message_at_idx" ON "business_conversations"("traveler_id", "last_message_at");

-- CreateIndex
CREATE INDEX "business_conversations_business_id_last_message_at_idx" ON "business_conversations"("business_id", "last_message_at");

-- CreateIndex
CREATE UNIQUE INDEX "business_conversations_business_id_traveler_id_key" ON "business_conversations"("business_id", "traveler_id");

-- CreateIndex
CREATE INDEX "business_messages_conversation_id_created_at_idx" ON "business_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "business_verification_docs_storage_key_key" ON "business_verification_docs"("storage_key");

-- CreateIndex
CREATE INDEX "business_verification_docs_business_id_created_at_idx" ON "business_verification_docs"("business_id", "created_at");

-- CreateIndex
CREATE INDEX "business_verification_docs_status_created_at_idx" ON "business_verification_docs"("status", "created_at");

-- CreateIndex
CREATE INDEX "business_reports_status_created_at_idx" ON "business_reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "business_reports_business_id_reporter_id_idx" ON "business_reports"("business_id", "reporter_id");

-- AddForeignKey
ALTER TABLE "business_conversations" ADD CONSTRAINT "business_conversations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_conversations" ADD CONSTRAINT "business_conversations_traveler_id_fkey" FOREIGN KEY ("traveler_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_messages" ADD CONSTRAINT "business_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "business_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_messages" ADD CONSTRAINT "business_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_verification_docs" ADD CONSTRAINT "business_verification_docs_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_reports" ADD CONSTRAINT "business_reports_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_reports" ADD CONSTRAINT "business_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Reglas de integridad
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_response_rate_chk" CHECK ("response_rate" IS NULL OR "response_rate" BETWEEN 0 AND 100);
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_response_minutes_chk" CHECK ("response_minutes" IS NULL OR "response_minutes" >= 0);
ALTER TABLE "business_messages" ADD CONSTRAINT "business_messages_body_chk" CHECK (char_length(btrim("body")) BETWEEN 1 AND 2000);
ALTER TABLE "business_reports" ADD CONSTRAINT "business_reports_details_chk" CHECK (char_length(btrim("details")) BETWEEN 10 AND 1000);
-- Un solo reporte abierto por persona y negocio.
CREATE UNIQUE INDEX "business_reports_open_uq" ON "business_reports" ("business_id", "reporter_id") WHERE "status" = 'OPEN';

-- Política de cancelación de hospedaje (la elige cada hotel; se copia en cada reserva)
ALTER TABLE "businesses" ADD COLUMN "lodging_cancellation_policy" "CancellationPolicy" NOT NULL DEFAULT 'MODERATE';
ALTER TABLE "lodging_bookings" ADD COLUMN "cancellation_policy" "CancellationPolicy" NOT NULL DEFAULT 'MODERATE',
ADD COLUMN "refund_cop" INTEGER,
ADD COLUMN "refund_percent" INTEGER,
ADD COLUMN "refund_reference" VARCHAR(120),
ADD COLUMN "refund_status" "RefundStatus",
ADD COLUMN "refunded_at" TIMESTAMPTZ(3);
CREATE INDEX "lodging_bookings_refund_status_idx" ON "lodging_bookings"("refund_status");
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_refund_check" CHECK (
  ("refund_cop" IS NULL OR ("refund_cop" BETWEEN 0 AND "total_cop" AND "refund_percent" BETWEEN 0 AND 100))
  AND ("refund_status" IS NULL OR "refund_cop" > 0)
  AND ("refund_status" IS DISTINCT FROM 'EXECUTED' OR ("refund_reference" IS NOT NULL AND "refunded_at" IS NOT NULL))
);
-- La liquidación al hotel descuenta lo devuelto al huésped.
ALTER TABLE "lodging_bookings" DROP CONSTRAINT "lodging_bookings_payout_check";
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_payout_check" CHECK ("payout_status" <> 'PAID' OR ("payout_cop" IS NOT NULL AND "payout_fee_cop" >= 0 AND "payout_cop" = "total_cop" - COALESCE("refund_cop", 0) - "payout_fee_cop" AND "payout_cop" >= 0 AND "payout_reference" IS NOT NULL));
