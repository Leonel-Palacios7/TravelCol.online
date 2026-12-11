-- Eventos pagos: un evento puede vender sus entradas con una experiencia publicada del proveedor.
ALTER TABLE "events" ADD COLUMN "ticket_service_id" UUID;
CREATE INDEX "events_ticket_service_id_idx" ON "events"("ticket_service_id");
ALTER TABLE "events" ADD CONSTRAINT "events_ticket_service_id_fkey" FOREIGN KEY ("ticket_service_id") REFERENCES "tourism_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;
