import { expect, test } from '@playwright/test';

test('la ficha del negocio destaca la galería y la amplía con miniaturas', async ({ page }) => {
  await page.goto('/negocios/demo-supermercado-la-economia');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Supermercado La Economía');
  const galeria = page.getByTestId('galeria-fotos');
  await expect(galeria.getByRole('button')).toHaveCount(5);
  await page.getByRole('button', { name: /Ver las \d+ fotos/ }).click();
  const visor = page.getByRole('dialog', { name: /Fotos de/ });
  await expect(visor).toBeVisible();
  await expect(visor.getByText(/1 \/ \d+/)).toBeVisible();
  await visor.getByRole('button', { name: 'Ver foto 3' }).click();
  await expect(visor.getByText(/3 \/ \d+/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(visor.getByText(/4 \/ \d+/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(visor).not.toBeVisible();
});
