-- Horario semanal estructurado de los negocios (aditivo: la columna de texto opening_hours se conserva).
ALTER TABLE "businesses" ADD COLUMN "weekly_hours" JSONB;
