import { expect, test } from '@playwright/test';
import { DEMO, login } from './helpers';

test('al cerrar sesión va a iniciar sesión y "Atrás" no muestra la cuenta', async ({ page }) => {
  await login(page, DEMO.tourist.email, DEMO.tourist.password);
  await page.goto('/cuenta');
  await expect(page).toHaveURL(/\/cuenta/);
  await page.getByRole('button', { name: 'Salir' }).first().click();
  await page.waitForURL((u) => u.pathname === '/ingresar');
  await page.goBack();
  // La página privada se vuelve a pedir al servidor, que ya no ve sesión y redirige.
  await page.waitForURL((u) => u.pathname === '/ingresar');
  await expect(page.getByRole('button', { name: /Ingresar|Iniciar sesión/ }).first()).toBeVisible();
});
