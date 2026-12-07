import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

/** Lado máximo de las fotos guardadas: suficiente para pantallas grandes y evita archivos enormes. */
const MAX_SIDE = 2560;

/**
 * Decodifica y vuelve a codificar una imagen subida por un usuario.
 *
 * - Elimina TODOS los metadatos (EXIF con coordenadas GPS, modelo de cámara, XMP, IPTC). sharp no
 *   copia metadatos a la salida salvo que se pida con `withMetadata`.
 * - Aplica la orientación EXIF antes de quitarla, para que la foto no quede girada.
 * - Rechaza archivos que no decodifican (polyglots, imágenes truncadas) y "bombas" de
 *   descompresión (`limitInputPixels`).
 * - Mantiene el formato original (JPEG, PNG o WebP) para no cambiar la extensión ya validada.
 */
export async function sanitizeImage(buffer: Buffer, mime: string): Promise<Buffer> {
  try {
    const img = sharp(buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true });
    switch (mime) {
      case 'image/jpeg':
        return await img.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
      case 'image/png':
        return await img.png({ compressionLevel: 9 }).toBuffer();
      case 'image/webp':
        return await img.webp({ quality: 85 }).toBuffer();
      default:
        throw new Error(`Tipo no soportado: ${mime}`);
    }
  } catch {
    throw new BadRequestException('La imagen está dañada o no se pudo procesar');
  }
}
