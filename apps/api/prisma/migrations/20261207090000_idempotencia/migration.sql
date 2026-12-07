-- Encabezado Idempotency-Key: respuestas guardadas 24 h por usuario y clave. Migración aditiva.
CREATE TABLE "idempotency_records" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "key" VARCHAR(128) NOT NULL,
  "request_hash" CHAR(64) NOT NULL,
  "status_code" INTEGER,
  "response_body" JSONB,
  "completed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "idempotency_records_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "idempotency_records_user_id_key_key" ON "idempotency_records"("user_id", "key");
CREATE INDEX "idempotency_records_created_at_idx" ON "idempotency_records"("created_at");
