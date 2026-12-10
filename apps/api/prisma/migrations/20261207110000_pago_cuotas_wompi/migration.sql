

-- CreateTable
CREATE TABLE "business_invoice_payments" (
    "id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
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

    CONSTRAINT "business_invoice_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "business_invoice_payments_reference_key" ON "business_invoice_payments"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "business_invoice_payments_provider_transaction_id_key" ON "business_invoice_payments"("provider_transaction_id");

-- CreateIndex
CREATE INDEX "business_invoice_payments_invoice_id_created_at_idx" ON "business_invoice_payments"("invoice_id", "created_at");

-- AddForeignKey
ALTER TABLE "business_invoice_payments" ADD CONSTRAINT "business_invoice_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "business_invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

