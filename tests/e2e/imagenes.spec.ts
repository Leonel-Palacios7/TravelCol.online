import { test, expect } from '@playwright/test';

/**
 * Si una foto no carga (sin conexión con el optimizador, foto retirada, archivo borrado) se ve el
 * respaldo con los colores de la marca, nunca el ícono de imagen rota del navegador.
 */
test.describe('Imágenes sin errores', () => {
  for (const ruta of ['/', '/negocios', '/destinos/villeta', '/experiencias']) {
    test(`${ruta}: las fotos que fallan muestran el respaldo`, async ({ page }) => {
      await page.route('**/_next/image**', (r) => r.fulfill({ status: 502, body: '' }));
      await page.route('**/api/v1/media/public/**', (r) => r.fulfill({ status: 404, body: '' }));
      await page.goto(ruta);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 80));
        }
      });
      await expect(page.getByTestId('foto-respaldo').first()).toBeAttached();
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              [...document.images].filter(
                (i) => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0 && !i.src.includes('openstreetmap'),
              ).length,
          ),
        )
        .toBe(0);
    });
  }
});
