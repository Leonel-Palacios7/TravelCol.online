import { expect, test } from '@playwright/test';

/** Fase 2 del inglés: las páginas públicas cambian de idioma con la cookie tc_idioma. */
test.describe('Sitio público en inglés', () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: 'tc_idioma', value: 'en', domain: 'localhost', path: '/' }]);
  });

  test('fichas, planes y directorio se muestran en inglés', async ({ page }) => {
    await page.goto('/negocios/demo-hotel-mirador-del-rio');
    await expect(page.getByRole('heading', { name: 'Rooms and availability' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check availability' })).toBeVisible();
    await expect(page.getByText('Visitor reviews')).toBeVisible();

    await page.goto('/experiencias/demo-descenso-en-cascada');
    await expect(page.getByRole('heading', { name: 'About the experience' })).toBeVisible();
    await expect(page.getByText(/^Cancellation policy: /)).toBeVisible();

    await page.goto('/para-negocios');
    await expect(page.getByRole('heading', { name: 'Choose your plan' })).toBeVisible();
    await expect(page.getByText('How many months do you want to pay for?')).toBeVisible();

    await page.goto('/directorio/villeta/hoteles-y-hospedajes');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(' in Villeta');
  });

  test('historia, calendario y legal en inglés', async ({ page }) => {
    await page.goto('/destinos/villeta/historia');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.goto('/calendario-de-fiestas');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.goto('/legal');
    await expect(page.getByRole('note').filter({ hasText: 'available in Spanish only' })).toBeVisible();
  });
});

test('zz capturas en inglés', async ({ page, context }) => {
  test.skip(!process.env.CAPTURAS, 'solo bajo pedido');
  await context.addCookies([{ name: 'tc_idioma', value: 'en', domain: 'localhost', path: '/' }]);
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [ruta, nombre] of [['/negocios/demo-hotel-mirador-del-rio', 'ficha-hotel'], ['/experiencias/demo-descenso-en-cascada', 'ficha-experiencia'], ['/para-negocios', 'planes'], ['/destinos/villeta', 'municipio'], ['/negocios', 'comercios']] as const) {
    await page.goto(ruta);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `/tmp/capturas-en/${nombre}.png`, fullPage: false });
  }
});
