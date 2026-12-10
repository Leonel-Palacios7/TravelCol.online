-- Fase "Descubrir y comparar": horario estructurado, coordenadas, favoritos y reseñas de negocios.

-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "latitude" DECIMAL(9,6),
ADD COLUMN     "longitude" DECIMAL(9,6),
ADD COLUMN     "rating_avg" DECIMAL(3,2) NOT NULL DEFAULT 0,
ADD COLUMN     "rating_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "weekly_hours" JSONB;

-- CreateTable
CREATE TABLE "business_favorites" (
    "user_id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_favorites_pkey" PRIMARY KEY ("user_id","business_id")
);

-- CreateTable
CREATE TABLE "business_reviews" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PUBLISHED',
    "moderation_note" VARCHAR(300),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_review_photos" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" VARCHAR(60) NOT NULL,
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_review_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "business_favorites_business_id_idx" ON "business_favorites"("business_id");

-- CreateIndex
CREATE INDEX "business_reviews_business_id_status_created_at_idx" ON "business_reviews"("business_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "business_reviews_status_created_at_idx" ON "business_reviews"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "business_reviews_business_id_user_id_key" ON "business_reviews"("business_id", "user_id");

-- CreateIndex
CREATE INDEX "business_review_photos_review_id_sort_order_idx" ON "business_review_photos"("review_id", "sort_order");

-- AddForeignKey
ALTER TABLE "business_favorites" ADD CONSTRAINT "business_favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_favorites" ADD CONSTRAINT "business_favorites_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_reviews" ADD CONSTRAINT "business_reviews_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_reviews" ADD CONSTRAINT "business_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_review_photos" ADD CONSTRAINT "business_review_photos_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "business_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Restricciones de dominio que Prisma no expresa.
ALTER TABLE "business_reviews" ADD CONSTRAINT "business_reviews_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_latitude_check" CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90);
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_longitude_check" CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180);
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_coords_pair_check" CHECK (("latitude" IS NULL) = ("longitude" IS NULL));
