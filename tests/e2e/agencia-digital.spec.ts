import { expect, test, type Page } from '@playwright/test';
import { DEMO, login } from './helpers';

async function confirmar(page: Page, boton: string) {
  await page.getByRole('dialog').getByRole('button', { name: boton, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/** Agencia digital: catálogo público, pedido del negocio y cotización desde administración. */
test.describe.serial('Agencia digital', () => {
  test('la página pública muestra los servicios y lleva a pedir cotización', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Agencia digital' }).click();
    await expect(page).toHaveURL(/\/agencia-digital$/);
    const servicios = page.getByTestId('servicios-agencia').getByRole('article');
    await expect(servicios).toHaveCount(5);
    await expect(servicios.first()).toContainText('Fotografía profesional');
    await expect(servicios.first().getByText('Precio según cotización')).toBeVisible();
  });

  test('el dueño de un negocio pide un servicio y la administración lo cotiza', async ({ page }) => {
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/agencia?servicio=google-maps');
    const form = page.getByTestId('form-agencia');
    await form.getByLabel('Negocio').selectOption({ label: 'Hotel Mirador del Río (DEMO)' });
    await expect(form.getByLabel('Servicio')).toHaveValue('google-maps');
    await form.getByLabel('¿Qué necesitas?').fill('Queremos aparecer en Google Maps con fotos, horario y el enlace de reservas.');
    await form.getByTestId('enviar-agencia').click();
    await expect(page.getByTestId('pedido-enviado')).toBeVisible();
    const pedido = page.getByTestId('pedidos-agencia').getByRole('listitem').filter({ hasText: 'Perfil de Google Maps' }).first();
    await expect(pedido.getByTestId('estado-agencia')).toHaveText('Solicitado');

    await page.context().clearCookies();
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/agencia?status=REQUESTED');
    const fila = page.getByTestId('admin-agencia').getByRole('article').filter({ hasText: 'Perfil de Google Maps · Hotel Mirador del Río' }).first();
    await fila.getByRole('button', { name: 'Cotizar' }).click();
    await page.getByRole('dialog').getByLabel('Valor total (COP)').fill('180000');
    await page.getByRole('dialog').getByLabel(/Qué incluye/).fill('Creación del perfil, fotos y horario. Entrega en 5 días hábiles.');
    await confirmar(page, 'Enviar cotización');

    await page.context().clearCookies();
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/agencia');
    const cotizado = page.getByTestId('pedidos-agencia').getByRole('listitem').filter({ hasText: 'Perfil de Google Maps' }).first();
    await expect(cotizado.getByTestId('estado-agencia')).toHaveText('Cotizado');
    await expect(cotizado.getByTestId('cotizacion-agencia')).toContainText('180.000');
  });
});
