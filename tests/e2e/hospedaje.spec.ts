import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { DEMO, login, logout, registerAndVerify, sendSignedWompiEvent } from './helpers';

const HOTEL = 'demo-hotel-mirador-del-rio';

/**
 * Reservar hospedaje: el viajero busca por fechas, aparta una habitación y paga con Wompi (checkout
 * simulado + webhook firmado); el hotel ve la reserva y la administración registra la liquidación
 * con la comisión del 8 % (total menos comisión y costo de Wompi), igual en todos los planes.
 */
test.describe.serial('Reservar hospedaje', () => {
  const stamp = Date.now();
  const email = `huesped-${stamp}@prueba.test`;
  const password = `Clave-${randomUUID().slice(0, 8)}-Hue5`;
  // Fechas lejanas y distintas por corrida para no chocar con otras reservas de la base E2E.
  const base = new Date(Date.now() + (60 + (stamp % 200)) * 86_400_000);
  const checkIn = base.toISOString().slice(0, 10);
  const checkOut = new Date(base.getTime() + 2 * 86_400_000).toISOString().slice(0, 10);
  let code = '';

  test('la ficha del hotel muestra habitaciones con tarifa "desde" y cotiza por fechas', async ({ page }) => {
    await page.goto(`/negocios/${HOTEL}`);
    await expect(page.getByText('Habitaciones desde')).toBeVisible();
    const seccion = page.locator('#hospedaje');
    await expect(seccion.getByTestId('habitacion')).toHaveCount(2);
    // Espera la hidratación: antes de eso React restablecería los campos controlados.
    await page.waitForLoadState('networkidle');
    await seccion.getByLabel('Llegada').fill(checkIn);
    await seccion.getByLabel('Salida').fill(checkOut);
    await seccion.getByLabel('Huéspedes').fill('6');
    await expect(seccion.getByText('(2 noches)')).toBeVisible();
    await seccion.getByRole('button', { name: 'Ver disponibilidad' }).click();
    // Ninguna habitación demo admite 6 huéspedes.
    await expect(seccion.getByText(/Máximo \d huéspedes/).first()).toBeVisible();
    await seccion.getByLabel('Huéspedes').fill('2');
    await seccion.getByRole('button', { name: 'Ver disponibilidad' }).click();
    const doble = seccion.getByTestId('habitacion').filter({ hasText: 'Doble estándar' });
    await expect(doble.getByText(/\$\s?360\.000/)).toBeVisible();
  });

  test('un viajero reserva y paga con Wompi; queda confirmada', async ({ page }) => {
    await registerAndVerify(page, 'Huésped Prueba', email, password);
    await page.goto(`/negocios/${HOTEL}#hospedaje`);
    const seccion = page.locator('#hospedaje');
    await page.waitForLoadState('networkidle');
    await seccion.getByLabel('Llegada').fill(checkIn);
    await seccion.getByLabel('Salida').fill(checkOut);
    await seccion.getByRole('button', { name: 'Ver disponibilidad' }).click();
    const doble = seccion.getByTestId('habitacion').filter({ hasText: 'Doble estándar' });
    await doble.getByRole('button', { name: 'Reservar' }).click();
    await doble.getByLabel('Celular de contacto').fill('310 555 7788');
    await doble.getByLabel('Notas para el hotel (opcional)').fill('Llegamos tipo 4 p. m.');

    let captured: URL | null = null;
    await page.route('https://checkout.wompi.co/**', async (route) => {
      captured = new URL(route.request().url());
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Wompi (simulado en E2E)</title>' });
    });
    await doble.getByRole('button', { name: /Ir a pagar/ }).click();
    await expect.poll(() => captured !== null).toBe(true);
    const params = (captured as unknown as URL).searchParams;
    expect(params.get('amount-in-cents')).toBe('36000000');
    expect(params.get('redirect-url')).toContain('/cuenta/hospedajes?reserva=');
    code = params.get('reference')!.split('-').slice(0, 2).join('-');
    expect(code).toMatch(/^HS-/);

    const ok = await sendSignedWompiEvent({ reference: params.get('reference')!, status: 'APPROVED', amountInCents: 36_000_000 });
    expect(ok.body.outcome).toBe('PROCESSED');
    await page.unroute('https://checkout.wompi.co/**');
    await page.goto(new URL(params.get('redirect-url')!).pathname + new URL(params.get('redirect-url')!).search);
    await expect(page.getByText(`Tu reserva ${code} quedó confirmada`)).toBeVisible();
    await expect(page.getByTestId('mi-hospedaje').filter({ hasText: code }).getByText('Confirmada')).toBeVisible();
  });

  test('el hotel ve la reserva y gestiona su calendario', async ({ page }) => {
    await logout(page);
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/negocios');
    await page.locator('article', { hasText: 'Hotel Mirador del Río (DEMO)' }).getByRole('link', { name: 'Habitaciones y reservas' }).click();
    await expect(page.getByRole('heading', { name: /Hospedaje · Hotel Mirador del Río/ })).toBeVisible();
    const fila = page.getByTestId('reserva-hotel').filter({ hasText: code });
    await expect(fila).toContainText('Huésped Prueba');
    await expect(fila).toContainText(/310\s?555\s?7788/);
    await expect(fila).not.toContainText(email);

    // Calendario: cerrar una noche futura.
    const hab = page.getByTestId('habitacion-duenio').filter({ hasText: 'Doble estándar' });
    await expect(hab.getByTestId('calendario-habitacion')).toBeVisible();
    await hab.getByRole('button', { name: 'Mes siguiente' }).click();
    const dia = hab.getByRole('grid').getByRole('button').filter({ hasText: /^15/ }).first();
    await dia.click();
    await hab.getByRole('button', { name: 'Cerrar noches' }).click();
    await expect(hab.getByRole('status')).toContainText('1 noche actualizada');
    await expect(hab.getByRole('grid').getByRole('button').filter({ hasText: /^15/ }).first()).toContainText('Cerrada');
    await hab.getByRole('grid').getByRole('button').filter({ hasText: /^15/ }).first().click();
    await hab.getByRole('button', { name: 'Reabrir' }).click();
    await expect(hab.getByRole('status')).toContainText('1 noche actualizada');
  });

  test('la administración liquida al hotel con 8 % de comisión aunque sea Premium', async ({ page }) => {
    await logout(page);
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/hospedaje');
    const fila = page.locator('tr', { hasText: code });
    await fila.getByRole('button', { name: 'Registrar transferencia' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Costo de Wompi (COP)').fill('11000');
    await dialog.getByLabel('Referencia de la transferencia').fill(`TRF-${stamp}`);
    await dialog.getByRole('button', { name: 'Registrar', exact: true }).click();
    await page.goto('/admin/hospedaje?payout=PAID');
    await expect(page.locator('tr', { hasText: code })).toContainText(/\$\s?320\.200/);
  });
});
