import { expect, test } from '@playwright/test';
import { DEMO, login } from './helpers';

test.describe('Paneles por módulos', () => {
  test('administración: menú por módulos, pestañas del módulo Pagos y resumen con actividad por municipio', async ({ page }) => {
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin');
    await expect(page.getByTestId('dash-header')).toContainText(/Buenos días|Buenas tardes|Buenas noches/);
    await expect(page.getByTestId('asistente-panel')).toContainText('Acciones sugeridas');
    const actividad = page.getByTestId('actividad-municipio');
    await expect(actividad).toContainText('Actividad reciente');
    await actividad.getByRole('link', { name: 'Sasaima' }).click();
    await expect(page).toHaveURL(/municipio=sasaima/);

    await page.goto('/admin/finanzas');
    const tabs = page.getByTestId('modulo-tabs');
    await expect(tabs).toContainText('Todos los pagos');
    await expect(tabs).toContainText('Reembolsos');
    await expect(tabs).toContainText('Pagos a hoteles');
    const modulo = page.getByTestId('modulo-pagos');
    await expect(modulo).toContainText('Planes de negocios');
    await modulo.getByRole('link', { name: 'Villeta' }).first().click();
    await expect(page).toHaveURL(/municipio=villeta/);
    await expect(page.getByTestId('modulo-pagos')).toContainText('Por municipio');
  });

  test('viajero: módulo Mis pagos con filtros', async ({ page }) => {
    await login(page, DEMO.tourist.email, DEMO.tourist.password);
    await page.goto('/cuenta/pagos');
    await expect(page.getByRole('heading', { name: 'Mis pagos' })).toBeVisible();
    await expect(page.getByTestId('modulo-pagos')).toContainText('Experiencias');
    await expect(page.getByTestId('modulo-pagos')).not.toContainText('Planes de negocios');
    await expect(page.getByTestId('modulo-tabs')).toContainText('Cobros de mis negocios');
  });
});
