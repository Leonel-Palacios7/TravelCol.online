-- RNT del negocio (obligatorio para hospedajes, Ley 2068 de 2020 art. 38) y meses por cuota.
ALTER TABLE "businesses" ADD COLUMN "rnt_number" VARCHAR(10);
ALTER TABLE "businesses" ADD COLUMN "billing_months" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_billing_months_chk" CHECK ("billing_months" BETWEEN 1 AND 48);
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_rnt_number_chk" CHECK ("rnt_number" IS NULL OR "rnt_number" ~ '^[0-9]{3,10}$');

-- Cuotas de varios meses y mes de regalo de bienvenida.
ALTER TABLE "business_invoices" ADD COLUMN "months" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "business_invoices" ADD COLUMN "bonus_months" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "business_invoices" ADD CONSTRAINT "business_invoices_months_chk" CHECK ("months" BETWEEN 1 AND 48);
ALTER TABLE "business_invoices" ADD CONSTRAINT "business_invoices_bonus_chk" CHECK ("bonus_months" BETWEEN 0 AND 1);

-- Fotos del negocio y de cada habitación.
CREATE TABLE "business_media" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "alt" VARCHAR(200) NOT NULL,
    "credit" VARCHAR(200),
    "mime_type" VARCHAR(60) NOT NULL,
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "business_media_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "business_media_business_id_sort_order_idx" ON "business_media"("business_id", "sort_order");
ALTER TABLE "business_media" ADD CONSTRAINT "business_media_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "lodging_room_media" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "alt" VARCHAR(200) NOT NULL,
    "credit" VARCHAR(200),
    "mime_type" VARCHAR(60) NOT NULL,
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lodging_room_media_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "lodging_room_media_room_id_sort_order_idx" ON "lodging_room_media"("room_id", "sort_order");
ALTER TABLE "lodging_room_media" ADD CONSTRAINT "lodging_room_media_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "lodging_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Ajustes manuales de meses (la administración suma o resta, con motivo).
CREATE TABLE "business_month_adjustments" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "months" INTEGER NOT NULL,
    "reason" VARCHAR(300) NOT NULL,
    "actor_id" UUID NOT NULL,
    "paid_through_before" TIMESTAMPTZ(3),
    "paid_through_after" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "business_month_adjustments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "business_month_adjustments_months_chk" CHECK ("months" <> 0 AND "months" BETWEEN -48 AND 48)
);
CREATE INDEX "business_month_adjustments_business_id_created_at_idx" ON "business_month_adjustments"("business_id", "created_at");
ALTER TABLE "business_month_adjustments" ADD CONSTRAINT "business_month_adjustments_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Celular en las solicitudes de contacto (PQR).
ALTER TABLE "support_tickets" ADD COLUMN "phone" VARCHAR(20);

-- PayPal (dólares) además de Wompi (pesos) en las reservas.
ALTER TABLE "payments" ADD COLUMN "fx_rate_cop_per_usd" DECIMAL(12,4);
ALTER TABLE "lodging_payments" ADD COLUMN "provider" VARCHAR(20) NOT NULL DEFAULT 'WOMPI';
ALTER TABLE "lodging_payments" ADD COLUMN "fx_rate_cop_per_usd" DECIMAL(12,4);
