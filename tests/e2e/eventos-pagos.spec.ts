import { expect, test } from '@playwright/test';
import { DEMO, login } from './helpers';

/** Eventos pagos (entradas con una experiencia publicada, misma comisión) y paquetes turísticos. */
test.describe('Eventos pagos y paquetes', () => {
  test('un evento con entradas muestra «Comprar entradas» y lleva a la experiencia', async ({ page }) => {
    await page.goto('/eventos?municipio=villeta');
    const tarjeta = page.getByTestId('tarjeta-evento').filter({ hasText: 'Recorrido histórico nocturno' });
    await expect(tarjeta.getByTestId('evento-con-entradas')).toBeVisible();
    await tarjeta.click();
    await expect(page).toHaveURL(/\/eventos\/demo-recorrido-nocturno-villeta$/);
    const comprar = page.getByTestId('comprar-entradas');
    await expect(comprar).toBeVisible();
    await expect(comprar).toHaveAttribute('href', '/experiencias/demo-recorrido-historico-villeta');
    await comprar.click();
    await expect(page).toHaveURL(/\/experiencias\/demo-recorrido-historico-villeta$/);
  });

  test('un evento sin entradas no muestra el botón de compra', async ({ page }) => {
    await page.goto('/eventos/demo-concierto-tunas-la-vega');
    await expect(page.getByTestId('whatsapp-organizador')).toBeVisible();
    await expect(page.getByTestId('comprar-entradas')).toHaveCount(0);
  });

  test('la página de paquetes explica el servicio y se enlaza desde el pie', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Paquetes turísticos' }).click();
    await expect(page).toHaveURL(/\/paquetes$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paquetes turísticos');
    await expect(page.getByRole('link', { name: 'Publicar un paquete' })).toBeVisible();
  });

  test('el proveedor puede elegir una de sus experiencias publicadas para vender entradas; el turista no ve esa opción', async ({ page }) => {
    await login(page, DEMO.provider.email, DEMO.provider.password);
    await page.goto('/cuenta/eventos/nuevo');
    const select = page.getByTestId('evento-entradas');
    await expect(select).toBeVisible();
    await expect(select.locator('option', { hasText: 'Salto de los Micos' })).toHaveCount(1);
  });

  test('el turista publica eventos sin la opción de entradas', async ({ page }) => {
    await login(page, DEMO.tourist.email, DEMO.tourist.password);
    await page.goto('/cuenta/eventos/nuevo');
    await expect(page.getByTestId('form-evento')).toBeVisible();
    await expect(page.getByTestId('evento-entradas')).toHaveCount(0);
  });
});
