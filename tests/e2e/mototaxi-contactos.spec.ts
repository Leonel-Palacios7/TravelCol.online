import { test, expect } from '@playwright/test';

/** Contactos oficiales por municipio en Pueblo Seguro y directorio de taxi, mototaxi y motocarguero. */
test('Pueblo Seguro muestra los contactos locales verificados y la línea nacional cuando falta uno', async ({ page }) => {
  await page.goto('/destinos/villeta/seguro');
  const contactos = page.getByTestId('contactos-locales');
  await expect(contactos.getByRole('link', { name: /313 273 1717/ })).toHaveAttribute('href', 'tel:+573132731717');
  await expect(contactos.getByRole('link', { name: /310 219 6747/ })).toHaveAttribute('href', 'tel:+573102196747');
  // Defensa Civil no tiene número local verificado: se ofrece la línea nacional 144.
  await expect(page.getByTestId('contacto-defensa-civil').getByRole('link', { name: '144' })).toHaveAttribute('href', 'tel:144');
  await expect(contactos.getByRole('link', { name: /Fuente oficial/ }).first()).toHaveAttribute('href', /^https:\/\//);

  await page.getByTestId('enlace-mototaxi').getByRole('link').click();
  await expect(page).toHaveURL(/\/mototaxi\?municipio=villeta$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Taxi, mototaxi y motocarguero en Villeta');
  await expect(page.getByTestId('lista-taxi')).toContainText('Taxi Villeta Express');
  await expect(page.getByTestId('lista-mototaxi')).toContainText('Don Jairo');
});

test('mototaxi filtra por municipio y muestra cómo inscribirse cuando no hay nadie', async ({ page }) => {
  await page.goto('/mototaxi');
  await expect(page.getByTestId('lista-mototaxi')).toContainText('Don Jairo');
  await page.getByTestId('mototaxi-municipios').getByRole('link', { name: 'Sasaima' }).click();
  await expect(page).toHaveURL(/municipio=sasaima/);
  await expect(page.getByText('Aún no hay taxis inscritos aquí')).toBeVisible();
  await expect(page.getByText('Aún no hay mototaxistas inscritos aquí')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Inscribirme' })).toHaveAttribute('href', '/cuenta/negocios/nuevo');
});
