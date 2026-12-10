-- Calendario de eventos por municipio. Cambio aditivo: tabla y tipos nuevos.
CREATE TYPE "EventCategory" AS ENUM ('FIESTA', 'CONCIERTO', 'FERIA', 'CULTURA', 'DEPORTE', 'GASTRONOMIA', 'RELIGIOSO', 'OTRO');
CREATE TYPE "EventStatus" AS ENUM ('PENDING', 'PUBLISHED', 'REJECTED', 'CANCELLED');

CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "destination_id" UUID NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "category" "EventCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3),
    "venue" VARCHAR(160) NOT NULL,
    "address" VARCHAR(200),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "price_info" VARCHAR(80),
    "organizer_name" VARCHAR(120) NOT NULL,
    "organizer_email" VARCHAR(254) NOT NULL,
    "organizer_phone" VARCHAR(20),
    "website" VARCHAR(200),
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "status" "EventStatus" NOT NULL DEFAULT 'PENDING',
    "moderation_note" VARCHAR(500),
    "submitted_by_id" UUID,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_status_starts_at_idx" ON "events"("status", "starts_at");
CREATE INDEX "events_destination_id_status_starts_at_idx" ON "events"("destination_id", "status", "starts_at");

ALTER TABLE "events" ADD CONSTRAINT "events_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
