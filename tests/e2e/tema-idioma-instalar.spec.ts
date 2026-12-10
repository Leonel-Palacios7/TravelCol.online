import { expect, test } from '@playwright/test';

test.describe('Modo oscuro, idioma e instalación', () => {
  test('el modo oscuro se activa, se guarda y respeta la elección al recargar', async ({ page }) => {
    await page.goto('/contacto');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('cambiar-tema').first().click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 26, 25)');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('cambiar-tema').first().click();
    await expect(html).toHaveAttribute('data-theme', 'light');
  });

  test('cambia la interfaz a inglés y vuelve a español', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('cambiar-idioma').first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Everything each town has to offer');
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Local shops' })).toBeVisible();
    await page.goto('/contacto');
    await expect(page.getByRole('button', { name: 'Send request' })).toBeVisible();
    await page.getByTestId('cambiar-idioma').first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-CO');
    await expect(page.getByRole('button', { name: 'Enviar solicitud' })).toBeVisible();
  });

  test('la ventana para instalar se abre desde el pie y se cierra con "Ahora no"', async ({ page }) => {
    await page.goto('/contacto');
    await expect(page.getByTestId('powered-by')).toHaveAttribute('href', 'https://remydev.com');
    await page.getByTestId('abrir-instalar').click();
    const modal = page.getByTestId('modal-instalar');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: 'Instala TravelCol' })).toBeVisible();
    await expect(modal).toContainText('Ábrela como una app desde tu pantalla de inicio');
    await modal.getByRole('button', { name: 'Ahora no' }).click();
    await expect(modal).toBeHidden();
  });
});
