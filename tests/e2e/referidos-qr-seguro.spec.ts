import { test, expect } from '@playwright/test';
import { DEMO, login } from './helpers';

/** Referidos entre negocios y QR imprimible de Pueblo Seguro. */
test.describe('Referidos', () => {
  test('el dueño ve su código y el enlace para invitar a otros negocios', async ({ page }) => {
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/negocios');
    await page.getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).getByRole('link', { name: 'Editar' }).click();
    const codigo = page.getByTestId('codigo-referido');
    await expect(codigo).toBeVisible();
    await expect(codigo).toHaveText(/^[A-Z0-9]{8}$/);
    await expect(page.getByTestId('copiar-enlace-referido')).toBeVisible();
    await expect(page.getByTestId('resumen-referidos')).toBeVisible();
  });

  test('el formulario de negocio nuevo trae el código desde ?ref=', async ({ page }) => {
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/negocios/nuevo?ref=abcd1234');
    await expect(page.getByPlaceholder('ABCD2345')).toHaveValue('ABCD1234');
  });
});

test.describe('QR de Pueblo Seguro', () => {
  test('la página pública imprime cartel y hoja de adhesivos', async ({ page }) => {
    await page.goto('/destinos/sasaima/seguro');
    await expect(page.getByTestId('enlace-qr-seguro')).toBeVisible();
    await page.goto('/destinos/sasaima/seguro/imprimir');
    await expect(page.getByTestId('qr-cartel').locator('svg')).toHaveCount(1);
    await expect(page.getByTestId('qr-sin-dominio')).toBeVisible();
    await page.getByRole('tab', { name: 'Hoja de adhesivos' }).click();
    await expect(page.getByTestId('qr-adhesivos').locator('svg')).toHaveCount(12);
  });
});
