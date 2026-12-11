import { expect, test, type Page } from '@playwright/test';
import { DEMO, dbQuery, login } from './helpers';

async function confirmar(page: Page, boton: string) {
  await page.getByRole('dialog').getByRole('button', { name: boton, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/**
 * Extras a la carta y oferta para alcaldías. Va casi al final (zy-) porque el impulso pagado
 * hace aparecer vitrinas y «Patrocinado»; al terminar se cancela todo.
 */
test.describe.serial('Extras a la carta y alcaldías', () => {
  test.afterAll(async () => {
    await dbQuery(`UPDATE promo_extras SET status = 'CANCELLED', cancelled_at = now(), cancel_reason = 'Fin de la prueba E2E' WHERE status <> 'CANCELLED'`);
    await dbQuery(`UPDATE municipal_agreements SET status = 'CANCELLED', report_token = NULL WHERE status = 'ACTIVE'`);
  });

  test('para negocios muestra los precios de los extras y enlaza a alcaldías', async ({ page }) => {
    await page.goto('/para-negocios#extras');
    const precios = page.getByTestId('extras-precios');
    await expect(precios).toContainText('Impulso de temporada');
    await expect(precios).toContainText('40.000');
    await expect(precios).toContainText('Evento destacado');
    await expect(precios).toContainText('20.000');
    await page.getByRole('link', { name: 'Mira la licencia para municipios' }).click();
    await expect(page).toHaveURL(/\/para-alcaldias$/);
    await expect(page.getByTestId('modulos-alcaldia').getByRole('article')).toHaveCount(4);
    await expect(page.getByTestId('formas-alcaldia')).toContainText('Licencia anual');
    await expect(page.getByTestId('formas-alcaldia')).toContainText('Patrocinio');
    await page.getByTestId('cta-alcaldia').click();
    await expect(page).toHaveURL(/\/contacto\?tipo=PETICION$/);
  });

  test('el negocio compra un impulso de temporada, la administración registra el pago y sale primero con «Patrocinado»', async ({ page }) => {
    test.setTimeout(240_000);
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/extras');
    const form = page.getByTestId('form-extra');
    await form.getByTestId('tipo-IMPULSO_TEMPORADA').check();
    await form.getByTestId('extra-negocio').selectOption({ label: 'Hotel Mirador del Río (DEMO)' });
    await form.getByTestId('extra-semanas').selectOption('2');
    await expect(form.getByTestId('extra-total')).toContainText('80.000');
    await form.getByTestId('enviar-extra').click();
    await expect(page.getByTestId('extra-enviado')).toBeVisible();
    const mio = page.getByTestId('mis-extras').getByRole('listitem').filter({ hasText: 'Hotel Mirador del Río' }).first();
    await expect(mio.getByTestId('estado-extra')).toHaveText('Pendiente de pago');

    await page.context().clearCookies();
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/extras?status=PENDING_PAYMENT');
    const fila = page.getByTestId('admin-extras').getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).first();
    await fila.getByRole('button', { name: 'Registrar pago' }).click();
    await page.getByRole('dialog').getByLabel('Medio de pago').selectOption('TRANSFERENCIA');
    await page.getByRole('dialog').getByLabel('Referencia o comprobante').fill('TRX-E2E-01');
    await confirmar(page, 'Registrar pago');
    await page.goto('/admin/extras?status=PAID');
    await expect(page.getByTestId('admin-extras').getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).first().getByTestId('estado-extra')).toHaveText('Pagado');

    // El listado se cachea hasta 1 minuto: se recarga hasta que aparezca.
    await expect(async () => {
      await page.goto('/negocios?category=hoteles-y-hospedajes');
      const tarjeta = page.getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).first();
      await expect(tarjeta.getByTestId('chip-patrocinado')).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 150_000, intervals: [5_000] });
  });

  test('vitrina del inicio: solo semanas de temporada, con precio de la administración, y se muestra en el inicio', async ({ page }) => {
    test.setTimeout(240_000);
    await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
    await page.goto('/cuenta/extras?tipo=VITRINA_INICIO');
    const form = page.getByTestId('form-extra');
    await form.getByTestId('extra-negocio').selectOption({ label: 'Hotel Mirador del Río (DEMO)' });
    const semana = form.getByTestId('extra-semana-vitrina');
    await expect(semana).toBeVisible();
    await expect(semana.locator('option:not([disabled])').first()).toContainText(/cupos/);
    await expect(form.getByTestId('extra-total')).toContainText('60.000');
    await form.getByTestId('enviar-extra').click();
    await expect(page.getByTestId('extra-enviado')).toBeVisible();
    const mia = page.getByTestId('mis-extras').getByRole('listitem').filter({ hasText: 'Vitrina en el inicio' }).first();
    await expect(mia.getByRole('button', { name: 'Pagar ahora' })).toBeVisible();

    // Para verla hoy (la semana elegida puede ser futura), se activa una vitrina vigente directamente.
    await dbQuery(
      `INSERT INTO promo_extras (id, code, type, business_id, destination_id, requested_by_id, starts_at, ends_at, weeks, price_cop, status, paid_at, payment_method, payment_reference, updated_at)
       SELECT gen_random_uuid(), 'EX-E2E002', 'VITRINA_INICIO', b.id, b.destination_id, b.owner_id, now() - interval '1 hour', now() + interval '6 days', 1, 60000, 'PAID', now(), 'TRANSFERENCIA', 'E2E', now()
       FROM businesses b WHERE b.slug = 'demo-supermercado-la-economia'`,
    );
    await expect(async () => {
      await page.goto('/');
      await expect(page.getByTestId('vitrina-temporada')).toContainText('Supermercado La Economía', { timeout: 2_000 });
    }).toPass({ timeout: 150_000, intervals: [5_000] });
  });

  test('convenio de patrocinio: la administración lo registra y la guía muestra «Con el apoyo de»', async ({ page }) => {
    test.setTimeout(180_000);
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/convenios');
    await page.getByRole('button', { name: 'Registrar convenio' }).click();
    const d = page.getByRole('dialog');
    await d.getByLabel('Tipo').selectOption('PATROCINIO');
    await d.getByLabel('Municipio').selectOption('sasaima');
    await d.getByLabel('Entidad o empresa que contrata').fill('Cooperativa de Prueba');
    await d.getByLabel(/Nombre del patrocinador/).fill('Cooperativa de Prueba E2E');
    await confirmar(page, 'Registrar');
    await expect(page.getByTestId('admin-convenios').getByRole('article').filter({ hasText: 'Cooperativa de Prueba' }).first().getByTestId('estado-convenio')).toHaveText('Vigente');
    await expect(async () => {
      await page.goto('/destinos/sasaima');
      await expect(page.getByTestId('apoyo-municipio')).toContainText('Cooperativa de Prueba E2E', { timeout: 2_000 });
    }).toPass({ timeout: 150_000, intervals: [5_000] });
  });

  test('un evento destacado lleva el sello en la agenda', async ({ page }) => {
    test.setTimeout(180_000);
    const [ev] = await dbQuery<{ id: string; slug: string; submitted_by_id: string }>(
      `SELECT id, slug, submitted_by_id FROM events WHERE status = 'PUBLISHED' AND starts_at > now() + interval '1 day' ORDER BY starts_at LIMIT 1`,
    );
    test.skip(!ev, 'No hay eventos publicados por venir en los datos demo');
    await dbQuery(
      `INSERT INTO promo_extras (id, code, type, event_id, destination_id, requested_by_id, starts_at, ends_at, weeks, price_cop, status, paid_at, payment_method, payment_reference, updated_at)
       SELECT gen_random_uuid(), 'EX-E2E001', 'EVENTO_DESTACADO', e.id, e.destination_id, e.submitted_by_id, now(), e.starts_at + interval '1 day', 1, 20000, 'PAID', now(), 'TRANSFERENCIA', 'E2E', now()
       FROM events e WHERE e.id = $1`,
      [ev!.id],
    );
    await expect(async () => {
      await page.goto(`/eventos/${ev!.slug}`);
      await expect(page.getByTestId('evento-destacado')).toHaveText('Destacado', { timeout: 2_000 });
    }).toPass({ timeout: 150_000, intervals: [5_000] });
  });
});
