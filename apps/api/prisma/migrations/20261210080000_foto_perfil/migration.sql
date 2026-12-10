-- Foto de perfil del usuario (clave en el almacenamiento; la imagen se limpia de EXIF y se recorta cuadrada).
ALTER TABLE "users" ADD COLUMN "avatar_key" VARCHAR(200);
