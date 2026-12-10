import { randomUUID } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { registerAndVerify } from './helpers';

/** PNG válido de 64×48 px de un solo color, sin dependencias. */
function png(w = 64, h = 48): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, data: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [242, 140, 56]).flat())]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

test('el usuario sube, ve y quita su foto de perfil', async ({ page }) => {
  const email = `foto-${Date.now()}@prueba.test`;
  await registerAndVerify(page, 'Ana Foto', email, `Clave-${randomUUID().slice(0, 8)}-Fo7`);
  await page.goto('/cuenta/perfil');
  const caja = page.getByTestId('foto-perfil');
  await expect(caja.getByTestId('avatar-iniciales')).toHaveText('AF');
  await caja.locator('input[type=file]').setInputFiles({ name: 'yo.png', mimeType: 'image/png', buffer: png() });
  await expect(caja).toContainText('Foto de perfil actualizada.');
  await expect(caja.getByTestId('avatar')).toHaveAttribute('src', /\/api\/v1\/media\/public\/avatars\/.+\.webp$/);
  // También en el encabezado del sitio y en la tarjeta del panel.
  await page.reload();
  await expect(page.locator('header').getByTestId('avatar')).toBeVisible();
  await caja.getByRole('button', { name: 'Quitar' }).click();
  await expect(caja).toContainText('Quitaste tu foto de perfil.');
  await expect(caja.getByTestId('avatar-iniciales')).toBeVisible();
});
