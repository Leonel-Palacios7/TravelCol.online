-- Foto de perfil del usuario (archivo en la zona pública del almacenamiento, ya saneado).
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatar_key" VARCHAR(200);
