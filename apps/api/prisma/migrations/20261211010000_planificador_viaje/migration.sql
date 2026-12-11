-- Planificador de viaje: itinerario por días del viajero (experiencias, negocios, eventos, sitios y notas).
-- CreateEnum
CREATE TYPE "TripItemKind" AS ENUM ('EXPERIENCE', 'BUSINESS', 'EVENT', 'SITE', 'NOTE');

-- CreateTable
CREATE TABLE "trip_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "destination_slug" VARCHAR(80),
    "start_date" DATE,
    "days" INTEGER NOT NULL DEFAULT 2,
    "notes" VARCHAR(1000),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "trip_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trip_plan_items" (
    "id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "day" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" "TripItemKind" NOT NULL,
    "ref_slug" VARCHAR(140),
    "title" VARCHAR(140) NOT NULL,
    "time" VARCHAR(5),
    "note" VARCHAR(300),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_plan_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trip_plans_user_id_updated_at_idx" ON "trip_plans"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "trip_plan_items_plan_id_day_position_idx" ON "trip_plan_items"("plan_id", "day", "position");

-- AddForeignKey
ALTER TABLE "trip_plans" ADD CONSTRAINT "trip_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_plan_items" ADD CONSTRAINT "trip_plan_items_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "trip_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

