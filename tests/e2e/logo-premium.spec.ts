import { test, expect } from '@playwright/test';
import { DEMO, login } from './helpers';

// PNG de 1×1 px: suficiente para probar el flujo de subida.
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** Logo propio del plan Premium: el dueño lo sube y se ve en la ficha y en la tarjeta del directorio. */
test.describe.serial('Logo propio (Premium)', () => {
  test.setTimeout(150_000);
  test('el dueño de un negocio Premium sube su logo y aparece en la ficha y la tarjeta', async ({ page }) => {
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/negocios');
    await page.getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).getByRole('link', { name: 'Editar' }).click();
    const gestor = page.getByTestId('gestor-logo');
    await expect(gestor).toBeVisible();
    await gestor.getByTestId('subir-logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG_1PX });
    await expect(gestor.getByText('Tu logo ya se ve en el directorio.')).toBeVisible();

    // La ficha y el listado se guardan en caché unos segundos (15–30 s): se recarga hasta verlo.
    await expect(async () => {
      await page.goto('/negocios/demo-hotel-mirador-del-rio');
      await expect(page.getByTestId('logo-negocio').first()).toHaveAttribute('src', /\/logo-.+\.webp$/, { timeout: 2_000 });
    }).toPass({ timeout: 60_000, intervals: [3_000] });

    await expect(async () => {
      await page.goto('/negocios?q=Mirador');
      await expect(page.getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).getByTestId('logo-negocio')).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 60_000, intervals: [3_000] });
  });

  test('un negocio en plan Gratis ve la invitación a Premium en lugar del botón', async ({ page }) => {
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/negocios');
    await page.getByRole('article').filter({ hasText: 'Tienda Doña Rosa' }).getByRole('link', { name: 'Editar' }).click();
    const gestor = page.getByTestId('gestor-logo');
    await expect(gestor.getByRole('link', { name: 'Ver planes' })).toBeVisible();
    await expect(gestor.getByTestId('subir-logo')).toHaveCount(0);
  });
});
