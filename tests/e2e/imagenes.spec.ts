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

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test.describe('Imágenes: reintento y galería móvil', () => {
  test('una foto que falla una vez se reintenta y se ve bien', async ({ page }) => {
    const fallidas = new Set<string>();
    await page.route('**/_next/image**', (r) => {
      const url = r.request().url();
      if (!fallidas.has(url)) {
        fallidas.add(url);
        return r.fulfill({ status: 502, body: '' });
      }
      // Segunda vez: una imagen válida (sin depender de que el optimizador alcance Unsplash).
      return r.fulfill({ status: 200, contentType: 'image/png', body: PNG_1PX });
    });
    await page.goto('/destinos/villeta');
    const primera = page.locator('main img').first();
    await expect(primera).toBeVisible();
    await expect.poll(() => primera.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { timeout: 10_000 }).toBe(true);
    expect(fallidas.size).toBeGreaterThan(0);
  });

  test('en celular la galería de una experiencia se desliza', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/experiencias');
    await page.locator('a[href^="/experiencias/"]').first().click();
    const galeria = page.getByTestId('galeria-experiencia');
    await expect(galeria).toBeVisible();
    const { ancho, visible, cuadros } = await galeria.evaluate((g) => ({ ancho: g.scrollWidth, visible: g.clientWidth, cuadros: g.children.length }));
    test.skip(cuadros < 2, 'La experiencia tiene una sola foto');
    expect(ancho).toBeGreaterThan(visible);
    // La página no se desborda aunque la galería sí se desplace por dentro.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});
