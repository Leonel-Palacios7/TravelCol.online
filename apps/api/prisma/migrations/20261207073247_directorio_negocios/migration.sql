-- CreateEnum
CREATE TYPE "BusinessStatus" AS ENUM ('PENDING_REVIEW', 'PENDING_PAYMENT', 'ACTIVE', 'SUSPENDED', 'REJECTED');

-- CreateEnum
CREATE TYPE "BusinessInvoiceStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE', 'VOID');

-- CreateTable
CREATE TABLE "business_categories" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "icon" VARCHAR(40) NOT NULL,
    "adults_only" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_plans" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "price_cop" INTEGER NOT NULL,
    "features" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "businesses" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "category_id" UUID NOT NULL,
    "destination_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "address" VARCHAR(200) NOT NULL,
    "neighborhood" VARCHAR(120),
    "phone" VARCHAR(20) NOT NULL,
    "whatsapp" VARCHAR(20),
    "opening_hours" VARCHAR(200),
    "website" VARCHAR(200),
    "status" "BusinessStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "paid_through" TIMESTAMPTZ(3),
    "suspended_at" TIMESTAMPTZ(3),
    "review_notes" VARCHAR(500),
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_invoices" (
    "id" UUID NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "business_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "period_start" TIMESTAMPTZ(3) NOT NULL,
    "period_end" TIMESTAMPTZ(3) NOT NULL,
    "amount_cop" INTEGER NOT NULL,
    "due_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "BusinessInvoiceStatus" NOT NULL DEFAULT 'PENDING',
    "paid_at" TIMESTAMPTZ(3),
    "payment_method" VARCHAR(40),
    "payment_reference" VARCHAR(120),
    "recorded_by_id" UUID,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "business_categories_slug_key" ON "business_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_slug_key" ON "subscription_plans"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "businesses_slug_key" ON "businesses"("slug");

-- CreateIndex
CREATE INDEX "businesses_status_category_id_destination_id_idx" ON "businesses"("status", "category_id", "destination_id");

-- CreateIndex
CREATE INDEX "businesses_owner_id_idx" ON "businesses"("owner_id");

-- CreateIndex
CREATE INDEX "businesses_status_paid_through_idx" ON "businesses"("status", "paid_through");

-- CreateIndex
CREATE UNIQUE INDEX "business_invoices_code_key" ON "business_invoices"("code");

-- CreateIndex
CREATE INDEX "business_invoices_status_due_at_idx" ON "business_invoices"("status", "due_at");

-- CreateIndex
CREATE INDEX "business_invoices_business_id_created_at_idx" ON "business_invoices"("business_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "business_invoices_business_id_period_start_key" ON "business_invoices"("business_id", "period_start");

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "business_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_invoices" ADD CONSTRAINT "business_invoices_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_invoices" ADD CONSTRAINT "business_invoices_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Reglas que Prisma no expresa (escritas a mano)
-- ---------------------------------------------------------------------------
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_price_chk" CHECK ("price_cop" > 0);
ALTER TABLE "business_invoices"
  ADD CONSTRAINT "business_invoices_amount_chk" CHECK ("amount_cop" > 0),
  ADD CONSTRAINT "business_invoices_period_chk" CHECK ("period_end" > "period_start"),
  ADD CONSTRAINT "business_invoices_paid_chk" CHECK (("status" = 'PAID') = ("paid_at" IS NOT NULL));
-- Un negocio publicado (ACTIVE) siempre tiene una fecha de pago vigente registrada.
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_active_paid_chk" CHECK ("status" <> 'ACTIVE' OR "paid_through" IS NOT NULL);

-- Búsqueda por nombre en el directorio (pg_trgm ya existe desde la migración inicial).
CREATE INDEX "businesses_name_trgm" ON "businesses" USING gin ("name" gin_trgm_ops);
