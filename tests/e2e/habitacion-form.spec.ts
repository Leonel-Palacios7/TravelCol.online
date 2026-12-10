import { expect, test } from '@playwright/test';
import { DEMO, dbQuery, login } from './helpers';

test('el hotel crea una habitación escogiendo cada dato de listas desplegables', async ({ page }) => {
  await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
  await page.goto('/cuenta/negocios');
  await page.locator('article', { hasText: 'Hotel Mirador del Río (DEMO)' }).getByRole('link', { name: 'Habitaciones y reservas' }).click();
  await page.getByRole('button', { name: 'Agregar tipo de habitación' }).click();
  const form = page.getByRole('form', { name: 'Nueva habitación' });

  // Lo que el hotel ya usa en otras habitaciones sale primero.
  await expect(form.getByLabel('Tipo de habitación').locator('optgroup[label="Usadas en tu hotel"] option', { hasText: 'Doble estándar' })).toHaveCount(1);

  // "Partir de una habitación de tu hotel" copia camas, precio y servicios.
  await form.getByTestId('partir-de').selectOption({ index: 1 });
  await expect(form.getByLabel('Precio por noche', { exact: true })).not.toHaveValue('');
  await expect(form.getByLabel('Camas', { exact: true })).not.toHaveValue('');
  await expect(form.getByText('primero los que ya ofrece tu hotel')).toBeVisible();

  // Escoger "Familiar" sugiere camas y huéspedes.
  await form.getByLabel('Tipo de habitación').selectOption('Familiar');
  await expect(form.getByLabel('Camas', { exact: true })).toHaveValue('1 cama doble y 2 sencillas');
  await expect(form.getByLabel('Huéspedes máx.', { exact: true })).toHaveValue('4');

  // "Otro…" deja escribir un valor propio.
  await form.getByLabel('Camas', { exact: true }).selectOption({ label: 'Otro… (escribir)' });
  await form.getByLabel('Camas (otro valor)').fill('1 cama doble y 3 sencillas');

  await form.getByLabel('Usar una descripción sugerida').selectOption('Espacio pensado para familias: camas para todos, baño privado y espacio para guardar el equipaje.');
  await expect(form.getByLabel('Descripción', { exact: true })).toHaveValue(/familias/);
  await form.getByLabel('Cuántas hay', { exact: true }).selectOption('3');
  await form.getByLabel('Precio por noche', { exact: true }).selectOption({ label: '$250.000' });
  await form.getByRole('button', { name: 'Agregar habitación' }).click();

  const hab = page.getByTestId('habitacion-duenio').filter({ hasText: 'Familiar' });
  await expect(hab).toBeVisible();
  await expect(hab).toContainText('1 cama doble y 3 sencillas');
});

// La habitación de prueba no debe alterar las demás pruebas de hospedaje (cuentan 2 habitaciones).
test.afterAll(async () => {
  await dbQuery(`DELETE FROM lodging_rooms WHERE name = 'Familiar' AND beds = '1 cama doble y 3 sencillas'`);
});
