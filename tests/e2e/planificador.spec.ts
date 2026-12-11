import { test, expect } from '@playwright/test';
import { DEMO, login } from './helpers';

/** Planificador de viaje: añadir desde una ficha, organizar por días y exportar al calendario. */
test.describe('Planificador de viaje', () => {
  test('sin sesión, «Añadir a mi viaje» invita a ingresar', async ({ page }) => {
    await page.goto('/experiencias/demo-caminata-salto-de-los-micos');
    await page.getByTestId('agregar-a-viaje').click();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Ingresar' })).toHaveAttribute('href', '/ingresar?next=%2Fexperiencias%2Fdemo-caminata-salto-de-los-micos');
  });

  test('el viajero arma su plan desde la ficha, lo organiza y lo exporta', async ({ page }) => {
    await login(page, DEMO.tourist.email, DEMO.tourist.password);
    await page.goto('/experiencias/demo-caminata-salto-de-los-micos');
    await page.getByTestId('agregar-a-viaje').click();
    const dialogo = page.getByRole('dialog');
    await dialogo.getByTestId('elegir-plan').selectOption('nuevo');
    const nombre = `Paseo E2E ${Date.now()}`;
    await dialogo.getByLabel('Nombre del plan').fill(nombre);
    await dialogo.getByRole('button', { name: 'Agregar' }).click();
    await expect(dialogo.getByRole('status')).toContainText(`Agregado al día 1 de «${nombre}»`);
    await dialogo.getByTestId('ver-plan').click();

    await expect(page.getByRole('heading', { level: 1, name: nombre })).toBeVisible();
    const dia1 = page.getByTestId('dia-1');
    await expect(dia1.getByTestId('parada')).toHaveCount(1);
    await expect(dia1.getByRole('link', { name: /Salto de los Micos/ })).toBeVisible();

    // Un sitio propio en el día 2 y luego se pasa la experiencia al día 2.
    const dia2 = page.getByTestId('dia-2');
    await dia2.getByLabel('Qué').fill('Almuerzo en la plaza');
    await dia2.getByLabel('Hora').fill('13:00');
    await dia2.getByRole('button', { name: 'Agregar al día 2' }).click();
    await expect(dia2.getByTestId('parada')).toContainText('Almuerzo en la plaza');
    await dia1.getByLabel('Mover al día').selectOption('2');
    await expect(dia2.getByTestId('parada')).toHaveCount(2);
    await expect(dia1.getByText('Sin paradas todavía.')).toBeVisible();

    // Con fecha de inicio se puede exportar a .ics.
    await expect(page.getByTestId('exportar-ics')).toBeDisabled();
    await page.getByLabel('Desde').fill('2027-01-08');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(dia1.getByRole('heading')).toContainText('enero');
    const descarga = page.waitForEvent('download');
    await page.getByTestId('exportar-ics').click();
    expect((await descarga).suggestedFilename()).toMatch(/^paseo-e2e-\d+\.ics$/);

    await page.goto('/cuenta/viajes');
    await expect(page.getByTestId('mis-viajes').getByRole('link', { name: new RegExp(nombre) })).toContainText('2 paradas');
  });
});
