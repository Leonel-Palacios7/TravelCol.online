-- Idioma preferido del usuario (es/en) para sus correos.
ALTER TABLE "users" ADD COLUMN "locale" VARCHAR(2) NOT NULL DEFAULT 'es';
