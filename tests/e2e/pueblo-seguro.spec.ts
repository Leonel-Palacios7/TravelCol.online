import { test, expect } from '@playwright/test';

/** Pueblo Seguro: líneas de emergencia y lugares de ayuda del municipio con ruta para llegar. */
test('Pueblo Seguro de Villeta muestra líneas, lugares de ayuda y comparte ubicación', async ({ page, context }) => {
  await page.goto('/destinos/villeta');
  await page.getByTestId('enlace-pueblo-seguro').click();
  await expect(page).toHaveURL(/\/destinos\/villeta\/seguro$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Villeta');

  const lineas = page.getByTestId('lineas-emergencia');
  await expect(lineas.getByRole('link', { name: /123/ })).toHaveAttribute('href', 'tel:123');
  await expect(lineas.getByRole('link', { name: /#767/ })).toHaveAttribute('href', 'tel:%23767');

  // Con LUGARES_DEMO=1: hospital, policía y alcaldía de prueba (sin colegios ni bancos).
  const lugares = page.getByTestId('lugar-ayuda');
  await expect(lugares.filter({ hasText: 'Hospital de prueba' })).toBeVisible();
  await expect(lugares.filter({ hasText: 'Estación de policía de prueba' })).toBeVisible();
  await expect(lugares.filter({ hasText: 'Colegio de prueba' })).toHaveCount(0);
  await expect(lugares.first().getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\/\?/);

  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 5.0083, longitude: -74.4737 });
  await page.getByRole('button', { name: 'Ordenar por cercanía a mí' }).click();
  await expect(page.getByTestId('compartir-ubicacion')).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=.*5\.008300%2C-74\.473700/);
});

test('teléfonos confirmados: alcaldía de La Vega y hospital de Sasaima', async ({ page }) => {
  await page.goto('/destinos/la-vega/seguro');
  await expect(page.getByText('310 816 5848').first()).toBeVisible();
  await page.goto('/destinos/sasaima/seguro');
  await expect(page.getByText('(601) 846 8300').first()).toBeVisible();
});
