import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { API, DEMO, dbQuery, login, logout, registerAndVerify, sendSignedWompiEvent } from './helpers';

/**
 * Directorio de comercios con mensualidad:
 * directorio público → registro del negocio → aprobación (emite la 1.ª cuota) → pago con link de Wompi
 * (checkout simulado + webhook firmado) → negocio publicado → el administrador lo desactiva y ya no se ve.
 */
test.describe('Directorio público de comercios', () => {
  test('lista comercios activos, filtra por categoría y muestra la ficha con llamada y WhatsApp', async ({ page }) => {
    await page.goto('/negocios');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('cerca de tu viaje');
    await expect(page.getByText('Droguería Salud Villeta (DEMO)')).toBeVisible();
    // Un negocio en mora (Café de la Plaza) no aparece.
    await expect(page.getByText('Café de la Plaza (DEMO)')).toHaveCount(0);

    await page.getByRole('navigation', { name: 'Categorías de comercio' }).getByRole('link', { name: /Panaderías/ }).click();
    await expect(page).toHaveURL(/category=panaderias/);
    await expect(page.getByText('Panadería El Trigal (DEMO)')).toBeVisible();
    await expect(page.getByText('Droguería Salud Villeta (DEMO)')).toHaveCount(0);

    await page.getByRole('link', { name: 'Panadería El Trigal (DEMO)' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Panadería El Trigal (DEMO)' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Llamar/ })).toHaveAttribute('href', /^tel:\+57\d{10}$/);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join('\n')).toContain('"@type":"Bakery"');
  });

  test('la página de planes muestra precios en COP y las reglas de pago', async ({ page }) => {
    await page.goto('/para-negocios');
    await expect(page.getByRole('heading', { name: 'Elige tu plan' })).toBeVisible();
    for (const slug of ['gratis', 'destacado', 'premium']) await expect(page.getByTestId(`plan-${slug}`)).toBeVisible();
    await expect(page.getByText(/29\.900/).first()).toBeVisible();
    await expect(page.getByText(/79\.900/).first()).toBeVisible();
    await expect(page.getByText('5 días de gracia')).toBeVisible();
    // La tabla comparativa con otros directorios se quitó a pedido de Leonel (11-dic-2026).
    await expect(page.getByTestId('comparativa-planes')).toHaveCount(0);
    await expect(page.getByTestId('elegir-plan-destacado')).toHaveClass(/btn-3d/);
  });
});

test.describe.serial('Comercio nuevo: registro, aprobación, pago y desactivación', () => {
  const stamp = Date.now();
  const email = `comercio-${stamp}@prueba.test`;
  const password = `Clave-${randomUUID().slice(0, 8)}-Neg9`;
  const name = `Tienda E2E ${stamp}`;
  let invoiceId = '';

  async function confirmDialog(page: Page, button: string) {
    await page.getByRole('dialog').getByRole('button', { name: button, exact: true }).click();
  }

  test('1. el dueño registra su negocio y queda en revisión', async ({ page }) => {
    await registerAndVerify(page, 'Dueña Comercio', email, password);
    await page.goto('/cuenta/negocios/nuevo');
    await page.getByLabel('Nombre del negocio').fill(name);
    await page.getByLabel('Categoría').selectOption({ label: 'Tiendas de barrio' });
    await page.getByLabel('Dirección').fill('Calle 5 # 4-20');
    await page.getByLabel('Teléfono o celular').fill('3105557788');
    await page.getByLabel('Describe tu negocio').fill('Tienda de prueba automatizada con víveres, frutas de la región y domicilios en el casco urbano.');
    await page.getByRole('button', { name: 'Enviar a revisión' }).click();
    await expect(page.getByText(/Acepto la suscripción mensual/)).toBeVisible();
    await expect(page.locator('.field-error').first()).toBeVisible();
    await page.getByLabel(/Acepto la suscripción mensual/).check();
    await page.getByRole('button', { name: 'Enviar a revisión' }).click();
    await page.waitForURL(/\/cuenta\/negocios\?registrado=1/);
    const card = page.locator('article', { hasText: name });
    await expect(card.getByText('En revisión')).toBeVisible();
  });

  test('2. la administración aprueba y se emite la primera cuota', async ({ page }) => {
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/negocios');
    const card = page.locator('article', { hasText: name });
    await card.getByRole('button', { name: 'Aprobar' }).click();
    await page.getByRole('dialog').getByLabel(/Notas de verificación/).fill('Dirección y teléfono confirmados (E2E).');
    await confirmDialog(page, 'Aprobar');
    await expect(page.locator('article', { hasText: name })).toHaveCount(0);
  });

  test('3. el dueño paga la cuota con Wompi y el negocio queda publicado', async ({ page }) => {
    await login(page, email, password);
    await page.goto('/cuenta/negocios');
    const card = page.locator('article', { hasText: name });
    await expect(card.getByText('Pendiente del primer pago')).toBeVisible();
    await expect(card.getByText('Por pagar')).toBeVisible();

    let captured: URL | null = null;
    await page.route('https://checkout.wompi.co/**', async (route) => {
      captured = new URL(route.request().url());
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Wompi (simulado en E2E)</title>' });
    });
    await card.getByRole('button', { name: 'Pagar con Wompi' }).click();
    await expect.poll(() => captured !== null).toBe(true);
    const params = (captured as unknown as URL).searchParams;
    const [inv] = await dbQuery<{ id: string; amount_cop: number }>(
      `SELECT i.id, i.amount_cop FROM business_invoices i JOIN businesses b ON b.id = i.business_id WHERE b.name = $1`,
      [name],
    );
    invoiceId = inv!.id;
    expect(Number(params.get('amount-in-cents'))).toBe(inv!.amount_cop * 100);
    expect(params.get('signature:integrity')).toMatch(/^[a-f0-9]{64}$/);
    expect(params.get('redirect-url')).toContain(`/cuenta/negocios?cuota=${invoiceId}`);

    const ok = await sendSignedWompiEvent({ reference: params.get('reference')!, status: 'APPROVED', amountInCents: Number(params.get('amount-in-cents')) });
    expect(ok.status).toBe(200);
    expect(ok.body.outcome).toBe('PROCESSED');

    await page.unroute('https://checkout.wompi.co/**');
    await page.goto(`/cuenta/negocios?cuota=${invoiceId}`);
    await expect(page.getByText(/Pago recibido para la cuota/)).toBeVisible();
    await expect(page.locator('article', { hasText: name }).getByText('Publicado')).toBeVisible();

    await logout(page);
    await page.goto(`/negocios?q=${encodeURIComponent(name)}`);
    await expect(page.getByRole('link', { name })).toBeVisible();
  });

  test('4. el administrador lo desactiva y deja de verse en el directorio', async ({ page, request }) => {
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto(`/admin/negocios?status=ACTIVE&q=${encodeURIComponent(name)}`);
    const card = page.locator('article', { hasText: name });
    await card.getByRole('button', { name: 'Desactivar' }).click();
    await page.getByRole('dialog').getByLabel('Motivo').fill('Prueba E2E de desactivación manual.');
    await confirmDialog(page, 'Desactivar');
    await expect(page.locator('article', { hasText: name })).toHaveCount(0);

    // La API deja de exponerlo de inmediato (la web cachea el listado hasta 30 s).
    const list = await request.get(`${API}/businesses?q=${encodeURIComponent(name)}`);
    expect(((await list.json()) as { total: number }).total).toBe(0);
    const [b] = await dbQuery<{ slug: string; status: string }>('SELECT slug, status FROM businesses WHERE name = $1', [name]);
    expect(b!.status).toBe('SUSPENDED');
    expect((await request.get(`${API}/businesses/${b!.slug}`)).status()).toBe(404);
  });
});
