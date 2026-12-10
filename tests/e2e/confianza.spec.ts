import { randomUUID } from 'node:crypto';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import { DEMO, dbQuery, login, logout, registerAndVerify, sendSignedWompiEvent } from './helpers';

const OWNER = { email: 'negocios.demo@travelcol.local', password: 'Demo-TravelCol-2026' };

/**
 * Mensajes y confianza: conversación viajero ↔ negocio, sello de verificado y filtro, reportes,
 * verificación documental, y cancelación de hospedaje con la política del hotel y reembolso.
 */
test.describe.serial('Mensajes y confianza', () => {
  const stamp = Date.now();
  const email = `viajero-msg-${stamp}@prueba.test`;
  const password = `Clave-${randomUUID().slice(0, 8)}-Msg7`;
  const pregunta = `¿Tienen pan integral sin azúcar? (${stamp})`;
  const respuesta = `Sí, sale a las 7 a. m. (${stamp})`;

  test('un viajero escribe a un negocio y el negocio le responde', async ({ page }) => {
    await registerAndVerify(page, 'Viajero Mensajes', email, password);
    await page.goto('/negocios/demo-panaderia-el-trigal');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await page.getByLabel(/Mensaje para Panadería El Trigal/).fill(pregunta);
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
    await page.waitForURL(/\/cuenta\/mensajes\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId('mensajes')).toContainText(pregunta);

    await logout(page);
    await login(page, OWNER.email, OWNER.password);
    await page.goto('/cuenta/mensajes?como=negocio');
    const fila = page.getByTestId('bandeja').getByRole('link').filter({ hasText: pregunta.slice(0, 30) });
    await expect(fila).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('link', { name: /Mensajes/ }).first()).toContainText(/\d/);
    await fila.click();
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Escribe un mensaje').fill(respuesta);
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByTestId('mensajes')).toContainText(respuesta);

    await logout(page);
    await login(page, email, password);
    await page.goto('/cuenta/mensajes');
    await expect(page.getByTestId('bandeja')).toContainText(respuesta);
    await page.goto('/negocios/demo-panaderia-el-trigal');
    await expect(page.getByRole('link', { name: 'Ver tu conversación' })).toBeVisible();
  });

  test('sello de verificado en la ficha y filtro «Solo verificados»', async ({ page }) => {
    await page.goto('/negocios/demo-panaderia-el-trigal');
    await expect(page.locator('section').first().getByText('Verificado')).toBeVisible();
    await page.goto('/negocios?verificado=1');
    const tarjetas = page.locator('article');
    await expect(tarjetas.first()).toBeVisible();
    const n = await tarjetas.count();
    for (let i = 0; i < n; i++) await expect(tarjetas.nth(i).getByText('Verificado')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tienda Doña Rosa (DEMO)' })).toHaveCount(0);
  });

  test('un viajero reporta un negocio y la administración lo resuelve', async ({ page }) => {
    await login(page, email, password);
    await page.goto('/negocios/demo-tienda-dona-rosa');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Reportar este negocio' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Motivo').selectOption('WRONG_INFO');
    await dlg.getByLabel('¿Qué pasó?').fill(`El horario publicado no coincide: estaba cerrado (${stamp}).`);
    await dlg.getByRole('button', { name: 'Enviar reporte' }).click();
    await expect(dlg.getByText('Gracias por avisarnos')).toBeVisible();

    await logout(page);
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/negocios/reportes');
    const rep = page.getByTestId('reporte').filter({ hasText: String(stamp) });
    await rep.getByRole('button', { name: 'Marcar resuelto' }).click();
    await page.getByRole('dialog').getByLabel('Respuesta al usuario').fill('Hablamos con la tienda y actualizó su horario.');
    await page.getByRole('dialog').getByRole('button', { name: 'Resolver' }).click();
    await page.goto('/admin/negocios/reportes?status=RESOLVED');
    await expect(page.getByTestId('reporte').filter({ hasText: String(stamp) })).toBeVisible();
  });

  test('el dueño sube su RUT y la administración verifica el negocio', async ({ page }) => {
    const [b] = await dbQuery<{ id: string }>(`SELECT id FROM businesses WHERE slug = 'demo-tienda-dona-rosa'`);
    await login(page, OWNER.email, OWNER.password);
    await page.goto(`/cuenta/negocios/${b!.id}/verificacion`);
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Tipo de documento').selectOption('RUT');
    await page.getByLabel(/Archivo/).setInputFiles(path.join(__dirname, 'fixtures', 'documento-prueba.pdf'));
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByTestId('estado-verificacion')).toContainText('Recibimos tu documento');

    await logout(page);
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/negocios/verificacion');
    const item = page.getByTestId('verificacion').filter({ hasText: 'Tienda Doña Rosa' });
    await item.getByRole('button', { name: 'Aprobar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Verificar negocio' }).click();
    await expect(page.getByTestId('verificacion').filter({ hasText: 'Tienda Doña Rosa' })).toHaveCount(0);
    const [v] = await dbQuery<{ verified_at: Date | null }>(`SELECT verified_at FROM businesses WHERE id = $1`, [b!.id]);
    expect(v!.verified_at).not.toBeNull();
  });

  test('cancelar un hospedaje pagado aplica la política del hotel y el admin registra el reembolso', async ({ page }) => {
    const base = new Date(Date.now() + (90 + (stamp % 150)) * 86_400_000);
    const checkIn = base.toISOString().slice(0, 10);
    const checkOut = new Date(base.getTime() + 86_400_000).toISOString().slice(0, 10);
    await login(page, email, password);
    await page.goto('/negocios/demo-hotel-hacienda-los-naranjos#hospedaje');
    const seccion = page.locator('#hospedaje');
    await page.waitForLoadState('networkidle');
    await seccion.getByLabel('Llegada').fill(checkIn);
    await seccion.getByLabel('Salida').fill(checkOut);
    await seccion.getByRole('button', { name: 'Ver disponibilidad' }).click();
    const hab = seccion.getByTestId('habitacion').first();
    await hab.getByRole('button', { name: 'Reservar' }).click();
    await expect(hab.getByTestId('politica-cancelacion')).toContainText('Cancelación Flexible');
    await hab.getByLabel('Celular de contacto').fill('310 555 7788');
    let captured: URL | null = null;
    await page.route('https://checkout.wompi.co/**', async (route) => {
      captured = new URL(route.request().url());
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Wompi (simulado en E2E)</title>' });
    });
    await hab.getByRole('button', { name: /Ir a pagar/ }).click();
    await expect.poll(() => captured !== null).toBe(true);
    const params = (captured as unknown as URL).searchParams;
    const ref = params.get('reference')!;
    const code = ref.split('-').slice(0, 2).join('-');
    await sendSignedWompiEvent({ reference: ref, status: 'APPROVED', amountInCents: Number(params.get('amount-in-cents')) });
    await page.unroute('https://checkout.wompi.co/**');

    await page.goto('/cuenta/hospedajes');
    const card = page.getByTestId('mi-hospedaje').filter({ hasText: code });
    await expect(card).toContainText('Si cancelas hoy te devolvemos');
    await card.getByRole('button', { name: 'Cancelar reserva' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Sí, cancelar' }).click();
    await expect(page.getByTestId('mi-hospedaje').filter({ hasText: code }).getByTestId('reembolso')).toContainText('en trámite');

    await logout(page);
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/hospedaje?payout=REFUND');
    const fila = page.locator('tr', { hasText: code });
    await fila.getByRole('button', { name: 'Registrar reembolso' }).click();
    await page.getByRole('dialog').getByLabel('Referencia del reembolso en Wompi').fill(`RF-${stamp}`);
    await page.getByRole('dialog').getByRole('button', { name: 'Registrar', exact: true }).click();
    await expect(page.locator('tr', { hasText: code })).toHaveCount(0);

    await logout(page);
    await login(page, email, password);
    await page.goto('/cuenta/hospedajes');
    await expect(page.getByTestId('mi-hospedaje').filter({ hasText: code }).getByTestId('reembolso')).toContainText(`ref. RF-${stamp}`);
  });
});
