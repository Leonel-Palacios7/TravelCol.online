import { test, expect } from '@playwright/test';
import { DEMO, login } from './helpers';

/** QR imprimible del negocio: cartel y hoja de adhesivos con la dirección pública de la ficha. */
test.describe('QR del negocio', () => {
  test('el dueño abre el QR desde su negocio, ve el cartel y la hoja de adhesivos', async ({ page }) => {
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/negocios');
    await page.getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).getByRole('link', { name: 'Editar' }).click();
    await page.getByTestId('ir-qr').click();

    const cartel = page.getByTestId('qr-cartel');
    await expect(cartel).toBeVisible();
    await expect(cartel.getByRole('heading', { name: 'Encuéntranos en TravelCol' })).toBeVisible();
    await expect(cartel).toContainText('Hotel Mirador del Río');
    await expect(cartel.locator('svg')).toHaveCount(1);
    await expect(cartel).toContainText('/negocios/demo-hotel-mirador-del-rio');
    // En E2E el sitio corre en localhost: avisa que ese QR aún no sirve para imprimir.
    await expect(page.getByTestId('qr-sin-dominio')).toBeVisible();

    await page.getByRole('tab', { name: 'Hoja de adhesivos' }).click();
    await expect(page.getByTestId('qr-adhesivos').locator('svg')).toHaveCount(12);
    await expect(page.getByTestId('imprimir-qr')).toBeVisible();
  });

  test('el QR de un negocio ajeno no se abre', async ({ page }) => {
    await login(page, DEMO.tourist.email, DEMO.tourist.password);
    await page.goto('/cuenta/negocios/00000000-0000-4000-8000-000000000000/qr');
    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
    await expect(page.getByTestId('hoja-qr')).toHaveCount(0);
  });
});
