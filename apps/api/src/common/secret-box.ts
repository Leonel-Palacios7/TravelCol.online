import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env';

/**
 * Cifrado autenticado (AES-256-GCM) para secretos que la aplicación necesita leer de vuelta,
 * como la semilla TOTP. Formato: v1.<iv>.<tag>.<cifrado> en base64url.
 *
 * La llave sale de MFA_ENCRYPTION_KEY (32 bytes en base64), obligatoria en producción. Así, una
 * copia de la base de datos sin la llave no permite generar códigos de segundo factor.
 */
function key(): Buffer {
  const raw = env().MFA_ENCRYPTION_KEY;
  if (raw) return Buffer.from(raw, 'base64');
  // Solo desarrollo y pruebas (env.ts lo prohíbe en producción).
  return createHash('sha256').update('travelcol-dev-only-mfa-key').digest();
}

export function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64url'), tag.toString('base64url'), data.toString('base64url')].join('.');
}

export function open(sealed: string): string {
  const [version, iv, tag, data] = sealed.split('.');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Formato de secreto cifrado no reconocido');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}
