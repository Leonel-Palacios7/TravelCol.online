import { expect, test } from '@playwright/test';

test.describe('Diseño responsivo (móvil)', () => {
  for (const path of ['/', '/experiencias', '/experiencias/demo-caminata-salto-de-los-micos', '/ingresar', '/registro', '/contacto', '/negocios', '/destinos/villeta', '/ofertas', '/legal', '/para-negocios', '/preguntas-frecuentes', '/eventos', '/calendario-de-fiestas', '/negocios-en-linea', '/destinos/villeta/seguro']) {
    test(`${path} no tiene desplazamiento horizontal`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  // Letra al 150 % (ajuste de accesibilidad del teléfono) en un celular angosto: nada ensancha la página.
  for (const path of ['/', '/destinos', '/negocios', '/negocios/demo-hotel-mirador-del-rio', '/destinos/la-vega/seguro', '/proveedores', '/para-negocios']) {
    test(`${path} con letra al 150 % no se sale de la pantalla`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto(path);
      await page.addStyleTag({ content: 'html{font-size:150% !important}' });
      await expect(async () => {
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(1);
      }).toPass({ timeout: 8_000 });
    });
  }

  test('con letra al 150 % el logo y el botón del menú caben en el encabezado', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/destinos');
    await page.addStyleTag({ content: 'html{font-size:150% !important}' });
    const boton = page.getByRole('button', { name: /menú/i });
    const caja = await boton.boundingBox();
    expect(caja && caja.x + caja.width).toBeLessThanOrEqual(360);
    await boton.click();
    await expect(page.locator('#menu-movil').getByTestId('cambiar-idioma')).toBeVisible();
  });

  test('el menú móvil abre la navegación principal', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /menú/i }).click();
    await expect(page.getByRole('link', { name: 'Cómo funciona' }).last()).toBeVisible();
  });
});
