-- Eventos de los municipios (fiestas, conciertos, ferias). Solo agrega tablas y tipos.
-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('FIESTA', 'CONCIERTO', 'FERIA', 'CULTURA', 'DEPORTE', 'GASTRONOMIA', 'RELIGIOSO', 'OTRO');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('PENDING', 'PUBLISHED', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "category" "EventCategory" NOT NULL,
    "destination_id" UUID NOT NULL,
    "venue" VARCHAR(140) NOT NULL,
    "address" VARCHAR(200),
    "lat" DECIMAL(9,6),
    "lng" DECIMAL(9,6),
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3),
    "price_text" VARCHAR(80),
    "organizer_name" VARCHAR(120) NOT NULL,
    "organizer_whatsapp" VARCHAR(20) NOT NULL,
    "organizer_email" VARCHAR(254),
    "external_url" VARCHAR(300),
    "status" "EventStatus" NOT NULL DEFAULT 'PENDING',
    "reject_reason" VARCHAR(500),
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "submitted_by_id" UUID NOT NULL,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");

-- CreateIndex
CREATE INDEX "events_status_starts_at_idx" ON "events"("status", "starts_at");

-- CreateIndex
CREATE INDEX "events_destination_id_status_starts_at_idx" ON "events"("destination_id", "status", "starts_at");

-- CreateIndex
CREATE INDEX "events_submitted_by_id_idx" ON "events"("submitted_by_id");

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_submitted_by_id_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

