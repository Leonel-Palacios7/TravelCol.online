import { expect, test } from '@playwright/test';
import { SERVICE_SLUG } from './helpers';

test('la experiencia sugiere otras del mismo municipio y vecinos en lugar de la lista de reseñas', async ({ page }) => {
  await page.goto(`/experiencias/${SERVICE_SLUG}`);
  const otras = page.getByTestId('otras-experiencias');
  await otras.scrollIntoViewIfNeeded();
  await expect(otras.getByRole('heading', { name: /Otras experiencias en .* y cerca/ })).toBeVisible();
  const tarjetas = otras.getByTestId('tarjeta-experiencia');
  expect(await tarjetas.count()).toBeGreaterThan(0);
  expect(await tarjetas.count()).toBeLessThanOrEqual(6);
  // No se repite la experiencia que se está viendo.
  await expect(otras.locator(`a[href="/experiencias/${SERVICE_SLUG}"]`)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Reseñas verificadas' })).toHaveCount(0);
});
