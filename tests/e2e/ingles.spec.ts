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

/** Fase 3: recuperación de cuenta, fechas de los paneles y textos del municipio. */
test.describe('Cuenta y paneles en inglés', () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: 'tc_idioma', value: 'en', domain: 'localhost', path: '/' }]);
  });

  test('recuperar contraseña y verificar correo', async ({ page }) => {
    await page.goto('/recuperar-contrasena');
    await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send link' })).toBeVisible();
    await page.goto('/verificar-correo');
    await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
    await expect(page.getByText('This link is not valid.')).toBeVisible();
  });

  test('el municipio y las fechas de las reservas salen en inglés', async ({ page }) => {
    await page.goto('/destinos/villeta');
    await expect(page.getByText('Warm weather about two hours from Bogotá', { exact: false }).first()).toBeVisible();

    await page.goto('/ingresar');
    await page.locator('input[type=email]').first().fill('turista.demo@travelcol.local');
    await page.locator('input[type=password]').first().fill('Demo-TravelCol-2026');
    await page.locator('form button[type=submit]').first().click();
    await page.waitForURL((u) => !u.pathname.startsWith('/ingresar'));
    await page.goto('/cuenta/reservas');
    const fechas = page.locator('main').getByText(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), /).first();
    await expect(fechas).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/(lunes|martes|miércoles|jueves|viernes|sábado|domingo), \d/);
  });
});
